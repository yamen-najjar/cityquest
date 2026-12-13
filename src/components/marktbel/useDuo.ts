'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { duo } from '@/content/marktbel';
import type { View } from '@/lib/marktbel-duo';
import type { Locale } from '@/i18n/config';

const key = 'cityquest:marktbel:duo';

export function useDuo(locale: Locale) {
  const [room, setRoom] = useState<View>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const token = useRef('');
  const inflight = useRef<AbortController | null>(null);
  const [paused, setPaused] = useState(false);

  const update = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    if (action === 'read' && (!token.current || inflight.current)) return;
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    const timeout = setTimeout(() => controller.abort(), 9000);
    if (action !== 'read') setBusy(true);
    function forget() {
      token.current = '';
      try { sessionStorage.removeItem(key); } catch { /* memory only */ }
      setRoom(undefined);
      setPaused(false);
    }
    try {
      const res = await fetch('/api/marktbel', {
        // Only staging needs the browser's HTTP auth. Its proxy strips that header before Next.
        method: 'POST', credentials: process.env.NEXT_PUBLIC_CQ_STAGE ? 'same-origin' : 'omit', cache: 'no-store', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, token: token.current, ...extra }),
      });
      const result = await res.json() as View | 'closed' | null;
      if (inflight.current !== controller) return;
      if (res.status === 404 || result === 'closed') {
        forget();
        setError(result === 'closed' ? '' : duo.invalid[locale]);
        return;
      }
      if (!res.ok || !result) throw new Error('unavailable');
      if (result.token) {
        token.current = result.token;
        try { sessionStorage.setItem(key, result.token); } catch { /* memory only */ }
      }
      setRoom(result);
      setPaused(false);
      setError('');
      return result;
    } catch {
      if (inflight.current !== controller) return;
      if (token.current) setPaused(true);
      else setError(duo.failed[locale]);
    } finally {
      clearTimeout(timeout);
      if (inflight.current === controller) {
        inflight.current = null;
        setBusy(false);
      }
    }
  }, [locale]);

  useEffect(() => {
    try { token.current = sessionStorage.getItem(key) ?? ''; } catch { /* memory only */ }
    const read = () => { if (!document.hidden && navigator.onLine) void update('read'); };
    const offline = () => { if (token.current) setPaused(true); };
    if (navigator.onLine) read(); else offline();
    const interval = setInterval(read, 2000);
    window.addEventListener('online', read);
    window.addEventListener('offline', offline);
    document.addEventListener('visibilitychange', read);
    return () => {
      inflight.current?.abort();
      inflight.current = null;
      clearInterval(interval);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', read);
      document.removeEventListener('visibilitychange', read);
    };
  }, [update]);

  return { room, update, error, busy, paused };
}
