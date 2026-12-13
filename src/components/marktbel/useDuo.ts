'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { duo } from '@/content/marktbel';
import { validHandle, type Membership, type View } from '@/lib/marktbel-duo';
import type { Locale } from '@/i18n/config';

const key = 'cityquest:marktbel:duo:v2';

// Only an opaque cookie selector and a deadline. Neither permits play by itself.
function saved(): Membership | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const m = JSON.parse(raw);
      if (validHandle(m?.handle) && Number.isSafeInteger(m.expires) && m.expires > Date.now() &&
          m.expires - Date.now() <= 45 * 60_000) return m;
    } catch { /* remove malformed record below */ }
    localStorage.removeItem(key);
  } catch { /* memory only */ }
}

function post(action: string, handle?: string, extra?: Record<string, unknown>, signal?: AbortSignal) {
  return fetch('/api/marktbel', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, browser: true, handle, ...extra }),
  });
}

export function useDuo(locale: Locale) {
  const [room, setRoom] = useState<View>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [available, setAvailable] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const member = useRef<Membership | undefined>(undefined);
  const inflight = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const clear = useCallback((message: string) => {
    const current = member.current;
    if (current && saved()?.handle === current.handle) {
      try { localStorage.removeItem(key); } catch { /* storage disabled */ }
    }
    member.current = undefined;
    window.clearTimeout(timer.current);
    inflight.current?.abort();
    inflight.current = null;
    setRoom(undefined);
    setRestoring(false);
    setPaused(false);
    setBusy(false);
    setTemporary(false);
    setError(message);
    setAvailable(!!saved());
  }, []);

  const activate = useCallback((m: Membership) => {
    member.current = m;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => clear(duo.invalid[locale]), Math.max(0, m.expires - Date.now()));
  }, [clear, locale]);

  const update = useCallback(async (action: string, extra?: Record<string, unknown>) => {
    const current = member.current;
    if (action === 'read' && (!current || inflight.current)) return;
    if (current && current.expires <= Date.now()) return clear(duo.invalid[locale]);
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    const timeout = setTimeout(() => controller.abort(), 9000);
    if (action !== 'read') setBusy(true);
    try {
      const res = await post(action, current?.handle, extra, controller.signal);
      const result = await res.json() as (View & Membership) | 'closed' | null;
      if (inflight.current !== controller) return;
      if (res.status === 404 && result === null) return clear(duo.invalid[locale]);
      if (result === 'closed' && res.ok) return clear('');
      if (!res.ok || !result || result === 'closed' || !validHandle(result.handle) ||
          !Number.isSafeInteger(result.expires) || (current && result.handle !== current.handle)) throw new Error();
      if (result.expires <= Date.now()) return clear(duo.invalid[locale]);
      if (!current) {
        const m = { handle: result.handle, expires: result.expires };
        if (location.hash === '#solo') history.replaceState(history.state, '', location.pathname);
        activate(m);
        try { localStorage.setItem(key, JSON.stringify(m)); } catch { setTemporary(true); }
      }
      setRoom(result);
      setRestoring(false);
      setPaused(false);
      setError('');
      return result;
    } catch {
      if (inflight.current !== controller) return;
      if (current) setPaused(true);
      else setError(duo.failed[locale]);
    } finally {
      clearTimeout(timeout);
      if (inflight.current === controller) {
        inflight.current = null;
        setBusy(false);
      }
    }
  }, [activate, clear, locale]);

  useEffect(() => {
    const m = saved();
    const solo = location.hash === '#solo';
    setAvailable(!!m && solo);
    setRestoring(!!m && !solo);
    if (m && !solo) activate(m);
    const read = () => { if (!document.hidden && navigator.onLine) void update('read'); };
    const offline = () => { if (member.current) setPaused(true); };
    const changed = (event: StorageEvent) => {
      if (event.key && event.key !== key) return;
      if (!member.current) setAvailable(!!saved());
      else if (saved()?.handle !== member.current.handle) clear(duo.invalid[locale]);
    };
    if (navigator.onLine) read(); else offline();
    const interval = setInterval(read, 2000);
    window.addEventListener('storage', changed);
    window.addEventListener('online', read);
    window.addEventListener('offline', offline);
    document.addEventListener('visibilitychange', read);
    return () => {
      inflight.current?.abort();
      inflight.current = null;
      window.clearTimeout(timer.current);
      clearInterval(interval);
      window.removeEventListener('storage', changed);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', read);
      document.removeEventListener('visibilitychange', read);
    };
  }, [activate, clear, locale, update]);

  function forget() {
    const handle = member.current?.handle;
    clear('');
    // The local marker can always be erased offline. Any unreachable cookie
    // expires at the original deadline, and cannot restore a room on its own.
    if (handle && navigator.onLine) void post('forget', handle).catch(() => {});
  }

  return { room, update, error, busy, paused, restoring, available, temporary, forget };
}
