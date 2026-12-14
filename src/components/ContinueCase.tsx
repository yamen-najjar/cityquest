'use client';

import { RouteBadge } from '@/components/RouteBadge';
import type { RouteStatus } from '@/content/route-status';
import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { loadPack } from '@/lib/engine/answer-client';
import { unfinished, type CaseSummary } from '@/lib/engine/resume';
import { SYNCED_EVENT } from '@/lib/engine/sync-events';
import { bellVersion } from '@/lib/marktbel-solo';
import { retained } from '@/lib/warm-page';

type Props = { catalogue: (CaseSummary & { route: RouteStatus })[]; locale: Locale; label: string };

async function playableOffline(slug: string, path: string) {
  if (process.env.NEXT_PUBLIC_CQ_STAGE === 'private' || !navigator.serviceWorker?.controller) return false;
  if (slug === 'marktbel') return retained(path, bellVersion); // pack embedded in the game page
  const pack = loadPack(slug);
  return !!pack && !pack.paid && retained(path, pack.version);
}

export function ContinueCase({ catalogue, locale, label }: Props) {
  const [link, setLink] = useState<{ href: string; title: string; route: RouteStatus }>();

  useEffect(() => {
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      // Hide stale links immediately while actual cached files are checked.
      if (!navigator.onLine) setLink(undefined);
      for (const { slug, title } of unfinished(catalogue, key => localStorage.getItem(key))) {
        const path = '/' + locale + '/play/' + slug;
        const ready = navigator.onLine || await playableOffline(slug, path);
        if (generation !== current) return;
        if (ready) {
          const route = catalogue.find(c => c.slug === slug)!.route;
          setLink({ href: path + (slug === 'marktbel' ? '#solo' : '#resume'), title, route });
          return;
        }
      }
      if (current === generation) setLink(undefined);
    }
    const events = ['pageshow', 'storage', 'online', 'offline', SYNCED_EVENT];
    events.forEach(event => window.addEventListener(event, refresh));
    document.addEventListener('visibilitychange', refresh);
    void refresh();
    return () => {
      generation++;
      events.forEach(event => window.removeEventListener(event, refresh));
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [catalogue, locale]);

  // A normal navigation also works directly from the service worker's page
  // cache. The fragment selects a mode, never a team, credential or save.
  return link ? (
    <a className="hm-resume" href={link.href}>
      <strong>{label}</strong>
      <span>{link.title}<span className="mt-2 block"><RouteBadge status={link.route} locale={locale} /></span></span>
      <svg className="tp-arrow" width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
        <path d="M1 7h15M10 1l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  ) : null;
}
