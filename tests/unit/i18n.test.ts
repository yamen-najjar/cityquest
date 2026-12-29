import { describe, expect, it } from 'vitest';
import { adventures, allAdventures } from '@/content/adventures';
import { bellLanding } from '@/content/marktbel-landing';
import { bell, puzzles, duo } from '@/content/marktbel';
import { photoList } from '@/content/photos';
import { presentedSlugs, getPresentation, getCityPresentation } from '@/content/presentation';
import { routeLabels, routeNotes } from '@/content/route-labels';
import { checkTextsForPublication } from '@/lib/admin/route-check';
import { cities } from '@/content/cities';
import { meta } from '@/content/meta';
import { missingTranslations } from '@/content/translations';
import { locales, swapLocale } from '@/i18n/config';
import { fmt, getDictionary } from '@/i18n/dictionary';

/** Every leaf path of an object, e.g. "home.how.0.title". */
function paths(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => paths(v, prefix ? `${prefix}.${k}` : k));
}

describe('dictionaries', () => {
  it('have the same keys in German, English, Dutch and Arabic', () => {
    const en = paths(getDictionary('en')).sort();
    expect(paths(getDictionary('de')).sort()).toEqual(en);
    expect(paths(getDictionary('nl')).sort()).toEqual(en);
    expect(paths(getDictionary('ar')).sort()).toEqual(en);
  });

  it('have no empty strings', () => {
    for (const l of locales) {
      const d = getDictionary(l);
      for (const p of paths(d)) {
        const v = p.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d);
        expect(typeof v === 'string' && v.trim().length > 0, `${l}:${p}`).toBe(true);
      }
    }
  });

  it('keep the same placeholders in every language', () => {
    const en = getDictionary('en');
    for (const l of ['de', 'nl', 'ar'] as const) {
      const d = getDictionary(l);
      for (const p of paths(en)) {
        const get = (o: unknown) => p.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)[k], o) as string;
        const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
        expect(vars(get(d)), `${l}:${p}`).toEqual(vars(get(en)));
      }
    }
  });
});

describe('content translations', () => {
  it('checks nested fields including partial locale maps, empty lines and fallback translations', () => {
    const content = {
      allAdventures, cities, meta, bell, bellLanding, puzzles, duo, routeLabels, routeNotes, photoList,
      stories: presentedSlugs.map(getPresentation),
      cityCards: cities.map(c => getCityPresentation(c.slug)),
    };
    expect(checkTextsForPublication('catalogue', content)).toEqual([]);
  });

  it('have a Dutch translation for every English text (nothing falls back to English)', () => {
    expect(meta.title.nl).toBe('De Lantaarnhoeders'); // the meta-mystery is localized too
    expect(missingTranslations.nl).toEqual([]);
  });

  it('give Dutch its own puzzle material where the puzzle depends on the language', () => {
    const lm = adventures.find((a) => a.slug === 'lost-manuscript')!;
    expect(lm.chapters.find((c) => c.id === 'message')!.puzzle.material!.nl).toEqual(['20 · 15 · 18 · 5 · 14']);
    expect(lm.chapters.find((c) => c.id === 'mirror')!.puzzle.material!.nl).toEqual(['N E L A H R E V']);
    const nr = adventures.find((a) => a.slug === 'neckar-ring')!;
    expect(nr.chapters.find((c) => c.id === 'whispers')!.puzzle.material!.nl).toEqual(['Zoek wie boeken bindt.']);
    // The scene subtitles are translated too.
    const line = nr.chapters.find((c) => c.id === 'box')!.scenes!.intro!.lines![0]!;
    expect(line.text.nl).toBe('Dit is van jou. Het heeft lang op je gewacht.');
  });
});

describe('helpers', () => {
  it('swapLocale keeps the rest of the path', () => {
    expect(swapLocale('/de/adventures/lost-manuscript', 'ar')).toBe('/ar/adventures/lost-manuscript');
    expect(swapLocale('/en', 'de')).toBe('/de');
    expect(swapLocale('/adventures', 'en')).toBe('/en/adventures');
  });
  it('fmt fills placeholders', () => {
    expect(fmt('{n} of {total}', { n: 2, total: 5 })).toBe('2 of 5');
    expect(fmt('{missing}', {})).toBe('{missing}');
  });
});
