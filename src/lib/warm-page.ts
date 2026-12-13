export type Step = { done: number; total: number; loading?: boolean };
export type Manifest = [string, string][];
export type WarmResult = { ok: boolean; cached?: number; failed?: number; bytes?: number; files?: Manifest };
export function askWorker(worker: ServiceWorker, urls: string[], progress?: (step: Step) => void): Promise<WarmResult> {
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

const READY_PREFIX = 'cityquest:offline-ready:';

export function recordDownload(path: string, version: string, files: Manifest) {
  localStorage.setItem(READY_PREFIX + path, JSON.stringify({ version, files }));
}

// A marker alone can outlive browser storage eviction. Check the actual files for this language.
export async function retained(path: string, version: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(READY_PREFIX + path) ?? 'null');
    if (saved?.version !== version || !Array.isArray(saved.files) || saved.files.length < 2 || saved.files.length > 1000) return false;
    const files: Manifest = saved.files;
    if (!files.some(([url]) => url === path) || !files.some(([url]) => url.startsWith('/_next/static/') && url.endsWith('.js'))) return false;
    const hits = await Promise.all(files.map(([url, cacheName]) => caches.match(url, { cacheName, ignoreVary: true })));
    return hits.every(Boolean);
  } catch {
    return false;
  }
}
