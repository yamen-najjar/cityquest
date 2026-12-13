import { bellVersion, miniKey, parseMini } from '../marktbel-solo';
import { parseProgress } from './progress';
import { progressKey } from './storage';

export type CaseSummary = { slug: string; title: string; chapters: string[] };

// Inspect only known, playable stories. Never pass the save or any user-entered
// text to the home view, nor use a slug from storage to construct a link.
export function unfinished(catalogue: CaseSummary[], read: (key: string) => string | null, now = Date.now()) {
  const cases: { slug: string; title: string; time: number }[] = [];
  for (const { slug, title, chapters } of catalogue) {
    try {
      if (slug === 'marktbel') {
        const mini = parseMini(read(miniKey(bellVersion)), now);
        if (mini && mini.step < 3) cases.push({ slug, title, time: mini.lastActiveAt });
        continue;
      }
      const raw = JSON.parse(read(progressKey(slug)) ?? 'null');
      const p = parseProgress(raw, slug);
      // The game can repair old records. Don't promote a repaired timestamp as
      // "just played", a damaged finale as unfinished, or impossible chapter jumps.
      if (!p || raw.decision !== null || raw.finishedAt !== null ||
          !Number.isSafeInteger(raw.startedAt) || !Number.isSafeInteger(raw.lastActiveAt) ||
          raw.startedAt <= 0 || raw.lastActiveAt < raw.startedAt || raw.lastActiveAt > now ||
          p.chapter > chapters.length || (p.chapter === chapters.length && p.stage !== 'travel') ||
          p.solved.length !== raw.solved.length || p.solved.length !== p.chapter + Number(p.stage === 'solved') ||
          p.solved.some((id, i) => chapters[i] !== id)) continue;
      cases.push({ slug, title, time: p.lastActiveAt });
    } catch { /* one broken or unavailable save should not hide the rest */ }
  }
  return cases.sort((a, b) => b.time - a.time);
}
