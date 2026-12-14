import type { Metadata } from 'next';
import { allAdventures } from '@/content/adventures';
import { answerKeys } from '@/content/answers.server';
import { routeLabels, routeStatus } from '@/content/route-status';
import { routeVersion } from '@/content/route-version.server';
import { missingTranslations } from '@/content/translations';
import { requireAdmin } from '@/lib/admin/access';
import { checkRoutes } from '@/lib/admin/route-check';
import { checkAdventure } from '@/lib/admin/content-check';
import { AdminHeader, Card, Pill, TableScroll } from '@/components/admin/ui';

export const metadata: Metadata = { title: 'Content check' };

// Read-only: the stories are still files in the repository. This page is the first step towards an
// editor: it shows, per adventure, whether everything an editor would have to keep consistent is.
export default async function AdminContent() {
  await requireAdmin();
  const routes = checkRoutes(allAdventures);
  const reports = allAdventures.map((a) => ({
    ...checkAdventure(a, answerKeys[a.slug], routes),
    route: routeStatus(a),
    version: routeVersion(a),
  }));
  const errors = reports.reduce((n, r) => n + r.issues.filter((i) => i.level === 'error').length, 0);
  const warnings = reports.reduce((n, r) => n + r.issues.filter((i) => i.level === 'warning').length, 0);
  const missingNl = missingTranslations.nl ?? [];

  return (
    <>
      <AdminHeader
        eyebrow="Stories"
        title="Content check"
        intro="Every adventure checked for what an editor must keep consistent: answers, hints, items, people, the evidence board, story choices, coordinates, QR codes and all four languages. This checks data only. Walking, accessibility, GPS and printed codes still need on-site testing."
      />
      <div className="mt-6 grid gap-5">
        <Card title="Summary" intro={`${reports.length} adventures · ${errors} error${errors === 1 ? '' : 's'} · ${warnings} warning${warnings === 1 ? '' : 's'} · ${missingNl.length} Dutch translation${missingNl.length === 1 ? '' : 's'} missing`}>
          <TableScroll>
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="[&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:text-[0.72rem] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ivory-mute">
                  <th>Adventure</th>
                  <th>Status</th>
                  <th>Chapters</th>
                  <th>Puzzle types</th>
                  <th>Clues</th>
                  <th>Board</th>
                  <th>Choices</th>
                  <th>Simulated stops</th>
                  <th>Check</th>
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
                          <summary className="cursor-pointer text-gold">{routeLabels[r.route].en} · Route version</summary>
                          <code className="mt-1 block max-w-60 select-all break-all">{r.version ?? 'Incomplete route'}</code>
                        </details>
                      </td>
                      <td>
                        <Pill tone={r.status}>{r.status}</Pill>
                      </td>
                      <td className="tabular-nums">{r.stats.chapters}</td>
                      <td className="tabular-nums">{r.stats.puzzleTypes}</td>
                      <td className="tabular-nums">{r.stats.clues}</td>
                      <td className="tabular-nums">{r.stats.board || '—'}</td>
                      <td className="tabular-nums">{r.stats.choices || '—'}</td>
                      <td className="tabular-nums">
                        {r.stats.simulatedCheckpoints}/{r.stats.chapters}
                      </td>
                      <td>{e ? <Pill tone="danger">{e} error{e === 1 ? '' : 's'}</Pill> : w ? <Pill tone="draft">{w} warning{w === 1 ? '' : 's'}</Pill> : <Pill tone="published">ok</Pill>}</td>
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
            <Card key={r.slug} title={r.title} intro="Resolve errors before publishing. Review warnings before promoting a draft.">
              <ul className="space-y-2 text-sm">
                {r.issues.map((i, n) => (
                  <li key={n} className="flex gap-3">
                    <Pill tone={i.level === 'error' ? 'danger' : 'draft'}>{i.level}</Pill>
                    <span>
                      <span className="text-ivory-mute">{i.where}: </span>
                      {i.message}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}

        {missingNl.length > 0 && (
          <Card title="Missing Dutch translations" intro="English texts with no entry in content/translations/nl.ts; players see the English text instead.">
            <ul className="list-disc space-y-1 ps-5 text-sm text-ivory-dim">
              {missingNl.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="Towards an editor" intro="What this page is a first step to.">
          <ul className="list-disc space-y-1 ps-5 text-sm text-ivory-dim">
            <li>Next: edit safe text fields (titles, descriptions, hints, translations) in the console, saved as reviewed changes and validated by these same checks before they go live.</li>
            <li>Later: chapters, puzzles, checkpoints and rewards, with version history. Answers stay server-side and the 3D scenes stay in code.</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
