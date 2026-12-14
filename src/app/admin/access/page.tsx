import { intlLocale } from '@/i18n/config';
import { adminLanguage } from '@/lib/admin/locale';
import { requireAdmin } from '@/lib/admin/access';
import { listEntitlements } from '@/lib/admin/data';
import { adventures } from '@/content/adventures';
import { AdminHeader, Card, Pill, TableScroll } from '@/components/admin/ui';
import { GrantForm } from '@/components/admin/GrantForm';
import { revokeAction } from './actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.rights };
}

export default async function AdminAccess() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const dates = new Intl.DateTimeFormat(intlLocale[locale], { day: '2-digit', month: 'short', year: 'numeric' });
  const entitlements = await listEntitlements();
  const options = adventures.map((a) => ({ slug: a.slug, title: a.title[locale] }));
  const titleOf = new Map(options.map((o) => [o.slug, o.title]));

  return (
    <>
      <AdminHeader
        eyebrow={t.access}
        title={t.rights}
        intro={t.accessIntro}
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title={t.granted} intro={t.who}>
          <TableScroll>
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>{t.player}</th>
                  <th>{t.adventure}</th>
                  <th>{t.source}</th>
                  <th>{t.grantedAt}</th>
                  <th />
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-white/5 [&_td]:px-3 [&_td]:py-2.5">
                {entitlements.map((e) => (
                  <tr key={`${e.userId}:${e.adventure}`}>
                    <td className="break-all" dir="ltr">{e.email}</td>
                    <td>{titleOf.get(e.adventure) ?? e.adventure}</td>
                    <td><Pill tone="off">{e.source === 'grant' ? t.manual : e.source === 'purchase' ? t.purchase : e.source === 'seed' ? t.seed : e.source}</Pill></td>
                    <td className="tabular-nums text-ivory-dim">{dates.format(new Date(e.grantedAt))}</td>
                    <td className="text-end">
                      <form action={revokeAction}>
                        <input type="hidden" name="userId" value={e.userId} />
                        <input type="hidden" name="adventure" value={e.adventure} />
                        <button type="submit" className="btn-ghost min-h-[32px] px-3 py-1 text-xs">{t.revoke}</button>
                      </form>
                    </td>
                  </tr>
                ))}
                {entitlements.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-ivory-mute">
                      {t.noGrants}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </Card>
        <Card title={t.grant} intro={t.grantIntro}>
          <GrantForm locale={locale} adventures={options} />
        </Card>
      </div>
    </>
  );
}
