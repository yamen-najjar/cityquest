import { adminLanguage } from '@/lib/admin/locale';
import { routeStatus } from '@/content/route-status';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GameClient } from '@/components/game/GameClient';
import { getAdventureAny } from '@/content/adventures';
import { getCity } from '@/content/cities';
import { getDictionary } from '@/i18n/dictionary';
import { requireAdmin } from '@/lib/admin/access';

// Admin-only preview: opens any adventure (including drafts) in the selected language, so it can be checked before
// publishing. Dynamic + gated; never prerendered or indexed.
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.preview };
}

export default async function AdminPreview({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { locale, t: labels } = await adminLanguage();
  const { slug } = await params;
  const a = getAdventureAny(slug);
  if (!a) notFound();
  const t = getDictionary(locale);

  return (
    <div className="-mx-4 sm:-mx-6">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gold/10 px-4 py-2 text-sm text-gold-soft sm:px-6">
        <span>{a.title[locale]}. {labels.previewHint}</span>
        <Link href="/admin/adventures" className="btn-ghost min-h-[32px] whitespace-nowrap px-3 py-1 text-xs">
          {labels.back}
        </Link>
      </div>
      <GameClient
        adventure={a}
        route={routeStatus(a)}
        locale={locale}
        cityName={getCity(a.city)?.name[locale] ?? a.city}
        t={t.game}
        achievements={t.achievements}
        languageLabel={t.nav.language}
        adminPreview
      />
    </div>
  );
}
