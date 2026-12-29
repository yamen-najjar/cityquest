import type { Guidance } from '@/i18n/admin-diagnostics';
// The admin console's content check: everything a story editor would have to keep consistent, checked over
// the stories as they ship today. It is the first step towards an adventure editor: before anything can be
// edited in the console, the console must be able to say what "valid" means. Pure, so it is unit-tested.
import type { Adventure, AnswerKey } from '@/content/types';
import { checkRoutes, type RouteIssue } from './route-check';
import { decodeReport } from '@/lib/engine/report';

export type Issue = { level: 'error' | 'warning'; where: string; message: string; action: Guidance };

/** The fewest evidence-board questions a published adventure may have. */
export const MIN_BOARD = 3;
/** The fewest phone messages a published adventure may have. */
export const MIN_MESSAGES = 6;

export interface ContentReport {
  slug: string;
  title: string;
  status: Adventure['status'];
  stats: { chapters: number; puzzleTypes: number; hints: number; clues: number; items: number; people: number; board: number; choices: number; simulatedCheckpoints: number };
  issues: Issue[];
}

export function checkAdventure(a: Adventure, key: AnswerKey | undefined, routes: RouteIssue[] = checkRoutes([a])): ContentReport {
  const issues: Issue[] = routes.filter(i => i.slug === a.slug).map(({ level, where, message, action }) => ({ level, where, message, action }));
  const error = (where: string, message: string, action: Guidance) => issues.push({ level: 'error', where, message, action });
  const warn = (where: string, message: string, action: Guidance) => issues.push({ level: 'warning', where, message, action });

  const chapterIds = a.chapters.map((c) => c.id);
  const itemIds = new Set(a.items.map((i) => i.id));
  const peopleIds = new Set(a.people.map((p) => p.id));
  const options = new Set(a.chapters.flatMap((c) => (c.choice?.options ?? []).map((o) => `${c.id}:${o.id}`)));

  if (new Set(chapterIds).size !== chapterIds.length) error('chapters', 'Two chapters share an id.', 'duplicate');
  for (const c of a.chapters) {
    const at = `chapter “${c.id}”`;
    if (!key?.[c.id]?.accepted.length) error(at, 'No accepted answer in answers.server.ts: the puzzle can never be solved.', 'answer');
    if (c.puzzle.hints.length !== 3) warn(at, `Has ${c.puzzle.hints.length} hints; every puzzle is meant to have 3 (the last one the solution).`, 'hints');
    if (!c.clues?.length) warn(at, 'Adds no clue to the journal.', 'clue');
    if (c.reward && !itemIds.has(c.reward)) error(at, `Rewards an item that does not exist: “${c.reward}”.`, 'unknown');
    if (c.puzzle.interview && !peopleIds.has(c.puzzle.interview.person)) error(at, `Interviews a person who does not exist: “${c.puzzle.interview.person}”.`, 'unknown');
    if (['logic', 'multiple-choice', 'interrogate', 'deduction'].includes(c.puzzle.type) && (c.puzzle.choices?.length ?? 0) < 2) error(at, 'A choice puzzle needs at least two choices.', 'options');
  }
  for (const p of a.people) {
    if (!chapterIds.includes(p.appears)) error(`person “${p.id}”`, `Appears in a chapter that does not exist: “${p.appears}”.`, 'unknown');
    for (const n of p.notes) {
      if (!chapterIds.includes(n.after)) error(`person “${p.id}”`, `A note follows a chapter that does not exist: “${n.after}”.`, 'unknown');
      if (n.when && !options.has(n.when)) error(`person “${p.id}”`, `A note depends on a story choice that does not exist: “${n.when}”.`, 'unknown');
    }
  }
  for (const q of a.board ?? []) {
    const at = `board “${q.id}”`;
    if (!chapterIds.includes(q.after)) error(at, `Opens after a chapter that does not exist: “${q.after}”.`, 'unknown');
    if (!key?.[`board:${q.id}`]?.accepted.length) error(at, 'No accepted answer: the question can never be worked out.', 'answer');
  }
  for (const combo of a.combinations ?? []) {
    for (const id of [...combo.from.split('+'), combo.to]) if (!itemIds.has(id)) error('combinations', `Uses an item that does not exist: “${id}”.`, 'unknown');
  }
  const whens = [
    ...(a.ending.revealIf ?? []).map((r) => ['ending reveal', r.when] as const),
    ...a.ending.decision.choices.flatMap((c) => (c.epilogueIf ?? []).map((e) => [`ending “${c.id}”`, e.when] as const)),
  ];
  for (const [where, when] of whens) if (!options.has(when)) error(where, `Depends on a story choice that does not exist: “${when}”.`, 'unknown');
  if (a.ending.decision.choices.length < 2) error('ending', 'The final decision needs at least two choices.', 'options');

  // Feature parity: every published adventure offers the same experience, so a new story ships with all
  // of it or is held back. A draft may still be missing pieces; there they are warnings. The list is the
  // one in docs/NEW-ADVENTURE.md.
  const missing = a.status === 'published' ? error : warn;
  for (const c of a.chapters) if (!c.scenes?.intro) missing(`chapter “${c.id}”`, 'No intro cutscene: every chapter opens with one (content/adventures/scenes.ts).', 'scene');
  if (!a.chapters.some((c) => c.scenes?.success)) missing('scenes', 'No success cutscene at all: give the key moments one.', 'scene');
  if ((a.board?.length ?? 0) < MIN_BOARD) missing('board', `The evidence board needs at least ${MIN_BOARD} questions (has ${a.board?.length ?? 0}).`, 'board');
  const choices = a.chapters.filter((c) => c.choice);
  if (!choices.length) missing('story', 'Needs at least one story choice that changes the story.', 'story');
  for (const c of choices) {
    for (const o of c.choice!.options) {
      const when = `${c.id}:${o.id}`;
      for (const ending of a.ending.decision.choices) {
        if (!(ending.epilogueIf ?? []).some((e) => e.when === when)) missing(`ending “${ending.id}”`, `Says nothing for the story choice “${when}”: every ending answers every choice.`, 'story');
      }
      if (!(a.ending.revealIf ?? []).some((r) => r.when === when)) missing('ending reveal', `The final scene does not change for “${when}”.`, 'story');
    }
  }
  if (!a.ending.artifact) missing('ending', 'No 3D artifact for the finale.', 'artifact');
  // The investigation kit (phone, documents, a fictional website, one lead of each kind, secrets).
  const phone = a.phone ?? [];
  if (phone.length < MIN_MESSAGES) missing('phone', `The phone needs at least ${MIN_MESSAGES} messages (has ${phone.length}).`, 'phone');
  if (!phone.some((m) => m.kind === 'call')) missing('phone', 'No voice message on the phone.', 'voice');
  if (!phone.some((m) => m.replies?.length)) missing('phone', 'No message the team can reply to.', 'replies');
  if (!phone.some((m) => m.from === 'unknown')) missing('phone', 'No message from a withheld number (a threat or a warning).', 'anonymous');
  if ((a.documents?.length ?? 0) < 2) missing('documents', 'Needs at least 2 documents (receipt, ticket, call log, note or newspaper).', 'documents');
  if (!a.pages?.length) missing('pages', 'Needs a fictional website page.', 'pages');
  for (const kind of ['confront', 'timeline', 'echo', 'listen'] as const) {
    if (!(a.leads ?? []).some((l) => l.kind === kind)) missing('leads', `No "${kind}" lead: every adventure has one lead of each kind.`, 'leads');
  }
  for (const l of a.leads ?? []) if (!key?.[`lead:${l.id}`]?.accepted.length) error(`lead “${l.id}”`, 'No accepted answer: the lead can never be followed up.', 'answer');
  if ((a.secrets?.length ?? 0) < 2) missing('secrets', 'Needs at least 2 secrets to find.', 'secrets');
  // Junior mode: every puzzle explained for young detectives.
  for (const c of a.chapters) {
    if (!c.puzzle.junior) missing(`chapter “${c.id}”`, 'Needs a junior line (puzzle.junior) for junior mode.', 'junior');
  }
  // Beyond the case: the letter a week later, the lantern sign, the printable dossier's brief.
  if (!a.ending.letter?.text?.en?.length) missing('ending', 'Needs a letter that arrives a week later (ending.letter).', 'letter');
  if (!a.token) missing('lantern sign', 'Needs a lantern sign for the meta-mystery (token, see content/meta.ts).', 'token');
  if (!a.dossier?.en?.length) missing('dossier', 'Needs a brief for the printable case dossier (dossier).', 'dossier');
  // Second truths for replays: at least one, each with another culprit and an answer that changes.
  if (!a.variants?.length) missing('variants', 'Needs a second truth for replays (variants, see Variant).', 'variants');
  const last = a.chapters[a.chapters.length - 1];
  for (const v of a.variants ?? []) {
    const where = `variant “${v.id}”`;
    if (!a.people.some((person) => person.id === v.culprit)) error(where, `Unknown culprit “${v.culprit}”.`, 'unknown');
    if (!key?.[`${last?.id}@${v.id}`] && !key?.[`report@${v.id}`]) error(where, `No answer changes: add "${last?.id}@${v.id}" or "report@${v.id}" to answers.server.ts.`, 'answer');
    for (const id of Object.keys(v.chapters ?? {})) if (!a.chapters.some((c) => c.id === id)) error(where, `Unknown chapter “${id}”.`, 'unknown');
    for (const id of Object.keys(v.phoneText ?? {})) if (!(a.phone ?? []).some((m) => m.id === id)) error(where, `Unknown message “${id}”.`, 'unknown');
    for (const id of Object.keys(v.notes ?? {})) if (!a.people.some((person) => person.id === id)) error(where, `Unknown person “${id}”.`, 'unknown');
    if (!(v.phone ?? []).length) missing(where, 'A second truth needs at least one new clue on the phone (variant.phone).', 'phoneVariant');
    const reportKey = key?.[`report@${v.id}`]?.accepted[0];
    if (reportKey && a.report) {
      const right = decodeReport(reportKey);
      for (const slot of a.report.slots) if (!slot.options.some((o) => o.id === right[slot.id])) error(where, `Report “${slot.id}” has no right answer in "report@${v.id}".`, 'answer');
    }
  }
  // Walk narration on the way to every checkpoint after the first.
  for (const c of a.chapters.slice(1)) {
    if (!c.walk?.length) missing(`chapter “${c.id}”`, 'Needs a walk narration (Chapter.walk) for the way to its checkpoint.', 'walk');
  }
  // Trust: replies that someone remembers, and a message that only that trust brings.
  if (!phone.some((m) => m.replies?.some((r) => r.trust))) missing('trust', 'Needs at least one phone reply that changes trust (reply.trust).', 'trust');
  if (!phone.some((m) => m.trust)) missing('trust', 'Needs at least one message that arrives only with trust (message.trust).', 'trustMessage');
  for (const m of phone) {
    if (m.trust && !a.people.some((person) => person.id === m.trust!.person)) error(`message “${m.id}”`, `Trust names an unknown person “${m.trust.person}”.`, 'unknown');
  }
  // Seasons: something different in the phone at Halloween and in winter.
  for (const season of ['halloween', 'winter'] as const) {
    if (!phone.some((m) => m.season === season)) missing('seasons', `Needs a ${season} message (message.season).`, 'season');
  }
  // The case report before the reveal: enough questions that "three right together" means something.
  if ((a.report?.slots.length ?? 0) < 5) missing('report', 'Needs a case report with at least 5 questions (see CaseReport).', 'report');
  if (a.report) {
    const right = decodeReport(key?.report?.accepted[0] ?? '');
    for (const slot of a.report.slots) {
      if (slot.options.length < 3) error(`report “${slot.id}”`, 'A question needs at least 3 options.', 'options');
      if (!slot.options.some((o) => o.id === right[slot.id])) error(`report “${slot.id}”`, 'No right answer in the "report" key of answers.server.ts.', 'answer');
    }
  }
  // A pursuer is a matter of tone, not a feature: the family story deliberately has none. But a pursuer
  // must have real stakes: what he takes when he catches the team, how to win it back, and the lost ending.
  if (a.pursuit && !a.pursuit.caught) missing('pursuer', 'Has a pursuer but no catch: add Pursuit.caught (the scene, the puzzle to win the item back, the lost ending).', 'pursuit');
  if (a.pursuit?.caught && !key?.recover?.accepted.length) error('pursuer', 'No accepted answer for winning back the stolen item (key "recover" in answers.server.ts).', 'answer');

  return {
    slug: a.slug,
    title: a.title?.en || a.slug,
    status: a.status,
    stats: {
      chapters: a.chapters.length,
      puzzleTypes: new Set(a.chapters.map((c) => c.puzzle.type)).size,
      hints: a.chapters.reduce((n, c) => n + c.puzzle.hints.length, 0),
      clues: a.chapters.reduce((n, c) => n + (c.clues?.length ?? 0), 0),
      items: a.items.length,
      people: a.people.length,
      board: a.board?.length ?? 0,
      choices: a.chapters.filter((c) => c.choice).length,
      simulatedCheckpoints: a.chapters.filter((c) => c.checkpoint?.simulated).length,
    },
    issues,
  };
}
