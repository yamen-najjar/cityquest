import { bellLanding, bellLandingPath } from '@/content/marktbel-landing';
import { RouteBadge } from '@/components/RouteBadge';
import { routeStatus } from '@/content/route-status';
import Link from 'next/link';
import { bell } from '@/content/marktbel';
import type { Locale } from '@/i18n/config';

export function BellTeaser({ locale }: { locale: Locale }) {
  return (
    <aside className="my-6 border-y border-current py-5">
      <p className="mb-2 text-sm">{bell.tag[locale]} <RouteBadge status={routeStatus({ slug: 'marktbel' })} locale={locale} /></p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link className="tp-btn" href={`/${locale}/play/marktbel`}>{bell.title[locale]}</Link>
        <Link className="tp-textlink" href={`/${locale}${bellLandingPath}`}>{bellLanding.about[locale]}</Link>
      </div>
    </aside>
  );
}
