import { intlLocale, isLocale, localeNames } from '@/i18n/config';
import { adminLanguage } from '@/lib/admin/locale';
import { requireAdmin } from '@/lib/admin/access';
import { listSubscribers, newsletterStats } from '@/lib/admin/data';
import { AdminHeader, Card, Pill, Tile, TableScroll } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.newsletter };
}

export default async function AdminNewsletter() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const dates = new Intl.DateTimeFormat(intlLocale[locale], { day: '2-digit', month: 'short', year: 'numeric' });
  const pill: Record<string, { tone: string; label: string }> = {
    confirmed: { tone: 'published', label: t.confirmed },
    pending: { tone: 'draft', label: t.pending },
    unsubscribed: { tone: 'danger', label: t.unsubscribed },
  };
  const [stats, subscribers] = await Promise.all([newsletterStats(), listSubscribers()]);

  return (
    <>
      <AdminHeader
        eyebrow={t.privacy}
        title={t.newsletter}
        intro={t.doubleOpt}
        actions={
          <a href="/admin/newsletter/export" className="btn-ghost min-h-[36px] px-4 text-sm">
            {t.export}
          </a>
        }
      />
      <div className="mt-6 flex flex-col gap-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3.5">
          <Tile k={t.confirmed} v={stats.confirmed} />
          <Tile k={t.pending} v={stats.pending} />
          <Tile k={t.unsubscribed} v={stats.unsubscribed} />
        </div>
        <Card title={t.subscribers} intro={t.emails}>
          <TableScroll>
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>{t.email}</th>
                  <th>{t.status}</th>
                  <th>{t.language}</th>
                  <th>{t.consent}</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-white/5 [&_td]:px-3 [&_td]:py-2.5">
                {subscribers.map((s) => {
                  const p = pill[s.status] ?? { tone: 'off', label: s.status };
                  return (
                    <tr key={s.email}>
                      <td className="break-all" dir="ltr">{s.email}</td>
                      <td><Pill tone={p.tone}>{p.label}</Pill></td>
                      <td>{isLocale(s.locale) ? localeNames[s.locale] : s.locale}</td>
                      <td className="tabular-nums text-ivory-dim">{dates.format(new Date(s.consentAt))}</td>
                    </tr>
                  );
                })}
                {subscribers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-ivory-mute">
                      {t.noSubscribers}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </Card>
      </div>
    </>
  );
}
