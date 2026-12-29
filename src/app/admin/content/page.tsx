import { issueGuidance } from '@/i18n/admin-diagnostics';
import { adminLanguage } from '@/lib/admin/locale';
import { allAdventures } from '@/content/adventures';
import { answerKeys } from '@/content/answers.server';
import { routeLabels, routeStatus } from '@/content/route-status';
import { routeVersion } from '@/content/route-version.server';
import { missingTranslations } from '@/content/translations';
import { requireAdmin } from '@/lib/admin/access';
import { checkRoutes } from '@/lib/admin/route-check';
import { checkAdventure } from '@/lib/admin/content-check';
import { AdminHeader, Card, Pill, TableScroll } from '@/components/admin/ui';

export async function generateMetadata() {
  const { t } = await adminLanguage();
  return { title: t.contentCheck };
}

// Read-only: the stories are still files in the repository. This page is the first step towards an
// editor: it shows, per adventure, whether everything an editor would have to keep consistent is.
export default async function AdminContent() {
  await requireAdmin();
  const { locale, t } = await adminLanguage();
  const routes = checkRoutes(allAdventures);
  const reports = allAdventures.map((a) => ({
    ...checkAdventure(a, answerKeys[a.slug], routes),
    title: a.title[locale] || a.slug,
    route: routeStatus(a),
    version: routeVersion(a),
  }));
  const errors = reports.reduce((n, r) => n + r.issues.filter((i) => i.level === 'error').length, 0);
  const warnings = reports.reduce((n, r) => n + r.issues.filter((i) => i.level === 'warning').length, 0);
  const missingNl = missingTranslations.nl ?? [];

  return (
    <>
      <AdminHeader
        eyebrow={t.stories}
        title={t.contentCheck}
        intro={t.checksIntro}
      />
      <div className="mt-6 grid gap-5">
        <Card title={t.summary} intro={[t.adventures + ': ' + reports.length, t.errors + ': ' + errors, t.warnings + ': ' + warnings, t.missing + ': ' + missingNl.length].join(' · ')}>
          <TableScroll>
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>{t.adventure}</th>
                  <th>{t.status}</th>
                  <th>{t.chapters}</th>
                  <th>{t.types}</th>
                  <th>{t.clues}</th>
                  <th>{t.board}</th>
                  <th>{t.choices}</th>
                  <th>{t.simulated}</th>
                  <th>{t.check}</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-white/5 [&_td]:px-3 [&_td]:py-2.5">
                {reports.map((r) => {
                  const e = r.issues.filter((i) => i.level === 'error').length;
                  const w = r.issues.length - e;
                  return (
                    <tr key={r.slug}>
                      <td>
                        <b className="font-semibold">{r.title}</b>
                        <span className="block text-xs text-ivory-mute">{r.slug}</span>
                        <details className="mt-1 text-xs">
                          <summary className="cursor-pointer text-gold">{routeLabels[r.route][locale]} · {t.version}</summary>
                          <code className="mt-1 block max-w-60 select-all break-all">{r.version ?? t.incomplete}</code>
                        </details>
                      </td>
                      <td>
                        <Pill tone={r.status}>{t[r.status]}</Pill>
                      </td>
                      <td className="tabular-nums">{r.stats.chapters}</td>
                      <td className="tabular-nums">{r.stats.puzzleTypes}</td>
                      <td className="tabular-nums">{r.stats.clues}</td>
                      <td className="tabular-nums">{r.stats.board || '—'}</td>
                      <td className="tabular-nums">{r.stats.choices || '—'}</td>
                      <td className="tabular-nums">
                        {r.stats.simulatedCheckpoints}/{r.stats.chapters}
                      </td>
                      <td>{e ? <Pill tone="danger">{t.errors}: {e}</Pill> : w ? <Pill tone="draft">{t.warnings}: {w}</Pill> : <Pill tone="published">{t.ok}</Pill>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        </Card>

        {reports
          .filter((r) => r.issues.length)
          .map((r) => (
            <Card key={r.slug} title={r.title} intro={t.fix}>
              <ul className="space-y-2 text-sm">
                {r.issues.map((i, n) => (
                  <li key={n} className="flex gap-3">
                    <Pill tone={i.level === 'error' ? 'danger' : 'draft'}>{t[i.level]}</Pill>
                    <div className="min-w-0">
                      <p>{issueGuidance(i, locale)}</p>
                      <bdi dir="ltr" className="text-xs text-ivory-mute">{i.where}</bdi>
                      <details className="text-xs">
                        <summary className="cursor-pointer text-gold">{t.technical}</summary>
                        <p lang="en" dir="ltr">{i.message}</p>
                      </details>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}

        {missingNl.length > 0 && (
          <Card title={t.missing} intro={t.missingIntro}>
            <ul className="list-disc space-y-1 ps-5 text-sm text-ivory-dim">
              {missingNl.map((s) => (
                <li key={s} lang="en" dir="ltr">{s}</li>
              ))}
            </ul>
          </Card>
        )}

        <Card title={t.editor}>
          <ul className="list-disc space-y-1 ps-5 text-sm text-ivory-dim">
            <li>{t.next}</li>
            <li>{t.later}</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
