import { intlLocale, isLocale, localeNames } from '@/i18n/config';
import { adminLanguage } from '@/lib/admin/locale';
import { requireAdmin } from '@/lib/admin/access';
import { listPlayers } from '@/lib/admin/data';
import { AdminHeader, Card, TableScroll } from '@/components/admin/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.players };
}

export default async function AdminPlayers() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const dates = new Intl.DateTimeFormat(intlLocale[locale], { day: '2-digit', month: 'short', year: 'numeric' });
  const players = await listPlayers();

  return (
    <>
      <AdminHeader eyebrow={t.people} title={t.players} intro={t.playersIntro} />
      <div className="mt-6">
        <Card title={t.accounts} intro={t.players + ': ' + players.length + ' · ' + t.progress}>
          <TableScroll>
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>{t.player}</th>
                  <th>{t.language}</th>
                  <th>{t.joined}</th>
                  <th>{t.owns}</th>
                  <th>{t.solved}</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-white/5 [&_td]:px-3 [&_td]:py-2.5">
                {players.map((p) => (
                  <tr key={p.id}>
                    <td className="break-all" dir="ltr">{p.email}</td>
                    <td>{isLocale(p.locale) ? localeNames[p.locale] : p.locale}</td>
                    <td className="tabular-nums text-ivory-dim">{dates.format(new Date(p.createdAt))}</td>
                    <td className="tabular-nums">{p.ownedCount || <span className="text-ivory-mute">{t.demoOnly}</span>}</td>
                    <td className="tabular-nums">{p.solved}</td>
                  </tr>
                ))}
                {players.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-ivory-mute">
                      {t.noPlayers}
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
