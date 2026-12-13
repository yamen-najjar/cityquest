import type { Adventure, Difficulty, GroupType, Theme } from '@/content/types';
import { normalizeAnswer } from './engine/normalize';

// A catalog entry does not need the eight-chapter engine's inventory, endings or payment fields.
export type Listing = Pick<Adventure, 'slug' | 'city' | 'title' | 'tagline' | 'theme' | 'difficulty' | 'durationMinutes' | 'groupTypes' | 'teamSize'>;
type Audience = GroupType | 'solo' | 'duo';

export interface CatalogFilters {
  q?: string;
  city?: string;
  theme?: Theme;
  duration?: 'short' | 'medium' | 'long';
  difficulty?: Difficulty;
  group?: Audience;
}

const themes: Theme[] = ['mystery', 'treasure', 'escape', 'detective'];
const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
const groups: Audience[] = ['solo', 'duo', 'friends', 'family', 'couples', 'corporate'];
const durations = ['short', 'medium', 'long'] as const;

/** Reads filters from a query string, dropping anything that is not a known value. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined);
  const pick = <T extends string>(k: string, allowed: readonly T[]) => {
    const v = one(k);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
  };
  return {
    q: one('q')?.slice(0, 80) || undefined,
    city: one('city')?.slice(0, 40) || undefined,
    theme: pick('theme', themes),
    duration: pick('duration', durations),
    difficulty: pick('difficulty', difficulties),
    group: pick('group', groups),
  };
}

function inDuration(a: Listing, d: CatalogFilters['duration']): boolean {
  if (!d) return true;
  const { min, max } = a.durationMinutes;
  if (d === 'short') return min <= 90;
  if (d === 'medium') return min < 150 && max >= 90;
  return max > 150;
}

/**
 * Search matches the title and tagline in every language, plus extra terms the page supplies (city and
 * theme names in every language), so "Heidelberg Mystery" or "هايدلبرغ" both find the demo.
 */
export function filterAdventures<T extends Listing>(list: readonly T[], f: CatalogFilters, extraTerms: (a: T) => string[] = () => []): T[] {
  const words = (f.q ?? '').split(/\s+/).map(normalizeAnswer).filter(Boolean);
  return list.filter((a) => {
    if (f.city && a.city !== f.city) return false;
    if (f.theme && a.theme !== f.theme) return false;
    if (f.difficulty && a.difficulty !== f.difficulty) return false;
    if (f.group === 'solo') {
      if (a.teamSize.min > 1) return false;
    } else if (f.group === 'duo') {
      if (!('onlineDuo' in a && a.onlineDuo)) return false;
    } else if (f.group && !a.groupTypes.includes(f.group)) return false;
    if (!inDuration(a, f.duration)) return false;
    if (words.length) {
      // A whole-field answer normalisation drops leading articles (e.g. "Die"). Also
      // index individual words so a pasted full title matches in every language.
      const hay = [...Object.values(a.title), ...Object.values(a.tagline), ...extraTerms(a)]
        .flatMap((text) => [text, ...text.split(/\s+/)]).map(normalizeAnswer);
      // Every word must appear somewhere.
      if (!words.every((w) => hay.some((h) => h.includes(w)))) return false;
    }
    return true;
  });
}

export const filterOptions = { themes, difficulties, groups, durations };
