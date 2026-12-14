import { routeLabels, routeNotes, type RouteStatus } from '@/content/route-labels';
import type { Locale } from '@/i18n/config';

type Props = { status: RouteStatus; locale: Locale; explain?: boolean; paper?: boolean };

export function RouteBadge({ status, locale, explain, paper }: Props) {
  const badge = (
    <span data-route-status={status}
      className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-md border px-2 py-1 align-middle text-sm font-semibold leading-snug ${paper ? 'border-current' : 'border-gold/50 bg-navy text-gold'}`}>
      <svg className="shrink-0" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {status === 'home' ? <path d="M2 9l8-7 8 7M4 8v9h4v-6h4v6h4V8" />
          : status === 'tested' ? <path d="M10 18s6-6 6-10a6 6 0 0 0-12 0c0 4 6 10 6 10ZM7.5 8l2 2 3-4" />
          : <><rect x="5" y="2" width="10" height="16" rx="2" /><path d="M9 15h2" /></>}
      </svg>
      {routeLabels[status][locale]}
    </span>
  );
  return explain ? (
    <span className="block space-y-2">
      {badge}
      <span className="block max-w-prose text-sm leading-relaxed">{routeNotes[status][locale]}</span>
    </span>
  ) : badge;
}
