import { formatPrice } from '@/lib/format';
import { adminLanguage } from '@/lib/admin/locale';
import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/access';
import { listAdventuresAdmin } from '@/lib/admin/data';
import { AdminHeader, Card, Pill, TableScroll } from '@/components/admin/ui';
import { setStatusAction } from './actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.adventures };
}

export default async function AdminAdventures() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const rows = await listAdventuresAdmin(locale);

  return (
    <>
      <AdminHeader
        eyebrow={t.content}
        title={t.adventures}
        intro={t.adventuresIntro}
      />
      <div className="mt-6 flex flex-col gap-3">
        <Card title={t.allStories} intro={t.hidden}>
          <TableScroll>
            <table className="w-full min-w-[620px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>{t.adventure}</th>
                  <th>{t.tier}</th>
                  <th>{t.price}</th>
                  <th>{t.chapters}</th>
                  <th>{t.owners}</th>
                  <th>{t.state}</th>
                  <th />
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-white/5 [&_td]:px-3 [&_td]:py-3 [&_td]:align-middle">
                {rows.map((a) => (
                  <tr key={a.slug}>
                    <td>
                      <div className="font-display text-base">{a.title}</div>
                      <div className="text-[0.78rem] text-ivory-mute">
                        <span className="tabular-nums" dir="ltr">{a.slug}</span>
                        {a.isDemo && ' · ' + t.demo}
                      </div>
                    </td>
                    <td className="capitalize">{a.tier === 'premium' ? t.premium : t.standard}</td>
                    <td className="tabular-nums">{formatPrice(a.priceCents, locale)}</td>
                    <td className="tabular-nums">{a.chapters}</td>
                    <td className="tabular-nums">{a.owners}</td>
                    <td><Pill tone={a.status}>{a.status === 'published' ? t.published : t.draft}</Pill></td>
                    <td className="text-end">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/preview/${a.slug}`} className="btn-ghost min-h-[32px] px-3 py-1 text-xs">{t.preview}</Link>
                        <form action={setStatusAction}>
                          <input type="hidden" name="slug" value={a.slug} />
                          <input type="hidden" name="status" value={a.status === 'published' ? 'draft' : 'published'} />
                          <button type="submit" className="btn-ghost min-h-[32px] px-3 py-1 text-xs">
                            {a.status === 'published' ? t.unpublish : t.publish}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </Card>
        <p className="text-sm text-ivory-mute">
          {t.deploy}
        </p>
      </div>
    </>
  );
}
