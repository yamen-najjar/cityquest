import { adminLanguage } from '@/lib/admin/locale';
import { requireAdmin } from '@/lib/admin/access';
import { overviewStats } from '@/lib/admin/data';
import { AdminHeader, Tile } from '@/components/admin/ui';

// Reads live counts per request; never prerendered.
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.overview };
}

export default async function AdminOverview() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const stats = await overviewStats();

  return (
    <>
      <AdminHeader eyebrow={t.dashboard} title={t.overview} intro={t.live} />
      <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5">
        <Tile k={t.players} v={stats.players} />
        <Tile k={t.week} v={stats.newThisWeek} d={t.joins} tone="up" />
        <Tile k={t.grantedCount} v={stats.entitlements} d={t.manual} />
        <Tile k={t.solvedCount} v={stats.solves.toLocaleString(locale)} d={t.recorded} />
      </div>
    </>
  );
}
