import { routeStatus } from '@/content/route-status';
import { getAdventure } from '@/content/adventures';
import { notFound } from 'next/navigation';
import { MarketBell } from '@/components/marktbel/MarketBell';
import { bellPack } from '@/content/marktbel.server';
import { bell } from '@/content/marktbel';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: isLocale(locale) ? bell.title[locale] : 'CityQuest',
    // This stateful screen is not a second edition of the landing page or the homepage.
    robots: { index: false, follow: true },
    description: null,
    alternates: null,
    openGraph: null,
  };
}
export default async function Mini({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const next = getAdventure('het-duivelshuis');
  return (
    <MarketBell
      route={routeStatus({ slug: 'marktbel' })}
      nextCase={next && { title: next.title[locale], route: routeStatus(next) }}
      locale={locale}
      pack={await bellPack()}
      offline={t.game.offline}
      back={t.cities.back}
    />
  );
}
