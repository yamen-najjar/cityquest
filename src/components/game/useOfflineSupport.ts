'use client';

// Gets a game ready for play without reception, while there still is reception: stores the answer pack,
// sends any answers solved offline earlier, and makes sure the page, its lazily loaded modules and the
// adventure's files are in the service worker's caches. The manual option also works with data saver.
import { useEffect, useRef, useState } from 'react';
import type { Adventure } from '@/content/types';
import { flushQueue, loadUsablePack, refreshPack } from '@/lib/engine/answer-client';
import { hardwareWebGL, webglAvailable } from '../three/support';

const READY_PREFIX = 'cityquest:offline-ready:';

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/** The adventure's chapters' cutscenes, so the 3D files they need are fetched (and cached) up front. */
function scenesOf(a: Adventure) {
  return a.chapters.flatMap((c) => [c.scenes?.intro, c.scenes?.success]);
}

/** The same decision as use3D(): the saved choice, else whether there is a real GPU. */
function wants3D(): boolean {
  let pref: string | null = null;
  try {
    pref = window.localStorage.getItem('cityquest:3d');
  } catch {
    /* no saved choice */
  }
  return pref === 'on' ? webglAvailable() : pref !== 'off' && hardwareWebGL();
}

type Connection = { saveData?: boolean; effectiveType?: string };
const connection = (): Connection | undefined => (navigator as Navigator & { connection?: Connection }).connection;

/** Data saver on, or a 2G-class connection: only the pack and the page itself are fetched. */
function lowData(): boolean {
  const c = connection();
  return !!c?.saveData || c?.effectiveType === 'slow-2g' || c?.effectiveType === '2g';
}

/** Loads the lazy chunks (map, scanner, 3D) and, where 3D is shown, the 3D files the adventure uses, so the service worker sees them. */
async function loadLazyParts(a: Adventure, report: (step: Step) => void) {
  // The chunks are small and always loaded, so a player who switches 3D on later still has them. The 3D
  // files are several megabytes: fetched only where the game would show 3D (see use3D).
  const jobs: Promise<unknown>[] = [import('./RealMap'), import('./QrScanner'), import('../three/Artifact3D'), import('../three/Lock3D'), import('../three/Map3D'), import('../three/cutscene/Cutscene3D')];
  if (wants3D()) {
    const preload = import('../three/cutscene/preload');
    for (const scene of scenesOf(a)) {
      if (scene) jobs.push(preload.then((m) => m.preloadScene(scene, true)));
    }
  }
  let done = 0;
  await Promise.all(jobs.map(async (job) => {
    await job;
    report({ done: ++done, total: jobs.length + 1, loading: true });
  }));
}

/** Every same-origin file this page has loaded so far, plus any photo the adventure names. */
function seenUrls(a: Adventure): string[] {
  const urls = new Set<string>();
  for (const e of performance.getEntriesByType('resource')) {
    try {
      const u = new URL(e.name);
      if (u.origin === location.origin) urls.add(u.pathname + u.search);
    } catch {
      /* ignore */
    }
  }
  for (const m of JSON.stringify(a).match(/\/photos\/[^"\\]+/g) ?? []) urls.add(m);
  return [...urls];
}

type Step = { done: number; total: number; loading?: boolean };
type Manifest = [string, string][];
export type WarmResult = { ok: boolean; cached?: number; failed?: number; bytes?: number; files?: Manifest };
type Phase = 'idle' | 'automatic' | 'preparing' | 'failed' | 'ready' | 'unsupported';

function askWorker(worker: ServiceWorker, urls: string[], progress?: (step: Step) => void): Promise<WarmResult> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (result: WarmResult) => {
      window.clearTimeout(timer);
      channel.port1.close();
      resolve(result);
    };
    const timer = window.setTimeout(() => finish({ ok: false }), 60_000);
    channel.port1.onmessage = ({ data }) => {
      if ('done' in data) progress?.(data);
      else finish(data);
    };
    worker.postMessage({ type: 'warm', page: location.pathname, urls, progress: !!progress }, [channel.port2]);
  });
}

declare global {
  interface Window {
    __cqWarm?: WarmResult;
  }
}

// A marker alone can outlive browser storage eviction. Check the actual files for this language.
async function retained(key: string, version: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (saved?.version !== version || !saved.files?.length) return false;
    const files: Manifest = saved.files;
    if (!files.some(([url]) => url === location.pathname)) return false;
    const hits = await Promise.all(files.map(([url, cacheName]) => caches.match(url, { cacheName, ignoreVary: true })));
    return hits.every(Boolean);
  } catch {
    return false;
  }
}

export function useOfflineSupport(a: Adventure, enabled = true) {
  const slug = a.slug;
  const [offline, setOffline] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState<Step | null>(null);
  const [hasPack, setHasPack] = useState(false);
  const request = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    let generation = 0;
    const key = READY_PREFIX + location.pathname;
    setOffline(!online());

    async function prepare(manual = false) {
      const id = ++generation;
      const active = () => id === generation;
      const update = (value: Phase) => { if (active()) setPhase(value); };
      setStep(null);
      update(manual ? 'preparing' : 'idle');
      try {
        const refresh = online() ? await refreshPack(slug) : null;
        if (!active()) return;
        if (online()) void flushQueue(slug);
        const pack = await loadUsablePack(slug);
        if (!active()) return;
        setHasPack(!!pack);
        if (!('serviceWorker' in navigator) || !('caches' in window) || process.env.NODE_ENV !== 'production') {
          return update('unsupported');
        }
        if (!pack || refresh === 'unavailable') return update('failed');
        if (!online() || (!manual && lowData())) {
          if (await retained(key, pack.version)) return update('ready');
          if (!online()) return update('failed');
        }
        const registration = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 30_000)),
        ]);
        if (!active()) return;
        const worker = registration?.active;
        if (!worker) return update('failed');
        if (!manual && lowData()) {
          await askWorker(worker, []);
          return; // A page and pack alone are not a complete download.
        }
        // Give a first-time visitor a deliberate download action. Keep the existing automatic
        // fallback for people who simply leave the start screen open or start playing.
        if (!manual && !(await retained(key, pack.version))) {
          await new Promise((resolve) => setTimeout(resolve, 8000));
        }
        if (!active()) return;
        update(manual ? 'preparing' : 'automatic');
        await Promise.race([
          loadLazyParts(a, (progress) => { if (active()) setStep(progress); }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('download timeout')), 90_000)),
        ]);
        if (!active()) return;
        const result = await askWorker(worker, seenUrls(a), (progress) => {
          if (active()) setStep(progress);
        });
        if (!active()) return;
        window.__cqWarm = result;
        if (!online() || !result.ok || !result.files?.length || (await loadUsablePack(slug))?.version !== pack.version) {
          return update('failed');
        }
        if (!active()) return;
        localStorage.setItem(key, JSON.stringify({ version: pack.version, files: result.files }));
        update('ready');
      } catch {
        update('failed');
      }
    }

    request.current = () => void prepare(true);
    const onOnline = () => {
      setOffline(false);
      void prepare();
    };
    const onOffline = () => {
      setOffline(true);
      void prepare();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    void prepare();
    return () => {
      generation++;
      request.current = () => {};
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [a, slug, enabled]);

  return { enabled, offline: enabled && offline, phase, step, hasPack, download: () => request.current() };
}
