import type { Metadata, ResolvingMetadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Arrow } from '@/components/Marks';
import { PhotoCredit, PhotoImage } from '@/components/Photo';
import { RouteBadge } from '@/components/RouteBadge';
import { bell } from '@/content/marktbel';
import { bellLanding as copy, bellLandingPath } from '@/content/marktbel-landing';
import { getPhoto } from '@/content/photos';
import { routeStatus } from '@/content/route-status';
import { isLocale } from '@/i18n/config';
import { fmt, getDictionary } from '@/i18n/dictionary';
import { alternates, ogLocale, siteUrl } from '@/lib/site';
import './marktbel.css';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const title = bell.title[locale] + ': ' + copy.genre[locale];
  const description = copy.description[locale];
  return {
    title, description,
    alternates: alternates(locale, bellLandingPath),
    openGraph: {
      type: 'website', siteName: 'CityQuest', locale: ogLocale[locale],
      images: (await parent).openGraph?.images,
      url: siteUrl + '/' + locale + bellLandingPath, title, description,
    },
  };
}

export default async function MarketBellIntroduction({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const base = '/' + locale;
  const photo = getPhoto('arnhem-korenmarkt');

  return (
    <article className="mb-case tp-wrap">
      <header className="mb-case__intro">
        <div>
          <p className="mb-case__label">
            <RouteBadge status={routeStatus({ slug: 'marktbel' })} locale={locale} />
            {copy.genre[locale]}
          </p>
          <h1>{bell.title[locale]}</h1>
          <p className="mb-case__hook">{copy.hook[locale]}</p>
          <p className="mb-case__lead">{copy.lead[locale]}</p>
          <Link className="tp-btn" href={base + '/play/marktbel'} prefetch={false}>
            {copy.play[locale]} <Arrow />
          </Link>
        </div>
        <figure>
          <PhotoImage id={photo.id} locale={locale} sizes="(min-width: 860px) 44vw, 100vw" priority />
          <figcaption className="tp-credit">
            <strong>{photo.title[locale]}</strong> <PhotoCredit photo={photo} template={t.site.photoCredit} />
          </figcaption>
        </figure>
      </header>
      <section aria-labelledby="how-to-play" className="mb-case__how">
        <h2 id="how-to-play">{copy.how[locale]}</h2>
        <div>
          <h3>{copy.solo[locale]}</h3>
          <p>{copy.soloText[locale]}</p>
        </div>
        <div>
          <h3>{copy.duo[locale]}</h3>
          <p>{copy.duoText[locale]}</p>
        </div>
        {process.env.NEXT_PUBLIC_CQ_STAGE !== 'private' && (
          <div>
            <h3>{copy.offline[locale]}</h3>
            <p>{fmt(copy.offlineText[locale], { download: t.game.offline.download })}</p>
          </div>
        )}
      </section>
      <footer className="mb-case__links">
        <Link className="tp-textlink" href={base + '/cities/arnhem'}>{copy.city[locale]} <Arrow /></Link>
        <Link className="tp-textlink" href={base + '/adventures'}>{t.catalog.title} <Arrow /></Link>
      </footer>
    </article>
  );
}
