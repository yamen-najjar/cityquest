import { RouteBadge } from '@/components/RouteBadge';
import { routeStatus } from '@/content/route-status';
import Link from 'next/link';
import { bell } from '@/content/marktbel';
import type { Locale } from '@/i18n/config';

export function BellTeaser({ locale }: { locale: Locale }) {
  return (
    <aside className="my-6 border-y border-current py-5">
      <p className="mb-2 text-sm">{bell.tag[locale]} <RouteBadge status={routeStatus({ slug: 'marktbel' })} locale={locale} /></p>
      <Link className="tp-btn" href={`/${locale}/play/marktbel`}>{bell.title[locale]}</Link>
    </aside>
  );
}
