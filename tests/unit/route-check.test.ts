import { describe, expect, it } from 'vitest';
import { allAdventures, getAdventure } from '@/content/adventures';
import { bell, duo, puzzles } from '@/content/marktbel';
import { localize, missingTranslations } from '@/content/translations';
import type { Localized } from '@/content/types';
import { checkRoutes, checkTextsForPublication } from '@/lib/admin/route-check';

const story = (slug = 'het-duivelshuis') => structuredClone(getAdventure(slug)!);

describe('route data before publication', () => {
  it('accepts the registered stories and does not invent stops for the home game', () => {
    expect(checkRoutes(allAdventures)).toEqual([]);
    expect(checkTextsForPublication('marktbel', { bell, puzzles, duo })).toEqual([]);
  });

  it('allows a simulated manual-only stop and requires coordinates when GPS or a real stop is declared', () => {
    const a = story();
    const cp = a.chapters[0]!.checkpoint;
    delete cp.coordinates;
    delete cp.code;
    cp.verification = ['manual'];
    expect(checkRoutes([a])).toEqual([]);
    cp.verification.push('gps');
    expect(checkRoutes([a])).toMatchObject([{ level: 'error', where: expect.stringContaining('coordinates') }]);
    cp.verification = ['manual'];
    cp.simulated = false;
    expect(checkRoutes([a])).toMatchObject([{ level: 'error', message: expect.stringContaining('Missing coordinates') }]);
  });

  it('rejects invalid pins, not legitimate zeroes and boundaries', () => {
    const a = story();
    const cp = a.chapters[0]!.checkpoint;
    for (const value of [null, {}, { lat: 51 }, { lat: '51', lng: 4 }, { lat: NaN, lng: 4 }, { lat: 51, lng: Infinity },
      { lat: -90.01, lng: 90 }, { lat: 90.01, lng: 0 }, { lat: 0, lng: -180.01 }, { lat: 0, lng: 180.01 }]) {
      Object.assign(cp, { coordinates: value });
      expect(checkRoutes([a])).toMatchObject([{ level: 'error', where: expect.stringMatching(/^chapters\[0\].*coordinates/) }]);
    }
    for (const coords of [{ lat: 0, lng: 4 }, { lat: -90, lng: 180 }, { lat: 90, lng: -180 }]) {
      cp.coordinates = coords;
      expect(checkRoutes([a])).toEqual([]);
    }
  });

  it('catches collisions within and across stories with both paths, never printing QR payloads', () => {
    const a = story(), b = story('neckar-ring');
    const code = a.chapters[0]!.checkpoint.code!;
    a.chapters[1]!.checkpoint.code = code;
    b.chapters[2]!.checkpoint.code = code;
    b.chapters[3]!.checkpoint.code = code.toUpperCase();
    const issues = checkRoutes([a, b]);
    expect(issues).toMatchObject([
      { slug: a.slug, where: expect.stringContaining('chapters[1]'), message: expect.stringContaining('het-duivelshuis chapters[0]') },
      { slug: b.slug, where: expect.stringContaining('chapters[2]'), message: expect.stringContaining('het-duivelshuis chapters[0]') },
    ]);
    expect(JSON.stringify(issues)).not.toContain(code);
  });

  it('does not count inactive QR, flags empty and unreadable codes, and limits draft errors to warnings', () => {
    const a = story(), draft = story('neckar-ring');
    draft.status = 'draft';
    const cp = a.chapters[0]!.checkpoint;
    draft.chapters[0]!.checkpoint.code = cp.code;
    expect(checkRoutes([draft, a])).toMatchObject([{ slug: draft.slug, level: 'warning' }]);
    cp.verification = ['manual'];
    expect(checkRoutes([draft, a])).toEqual([]);
    cp.verification.push('qr');
    cp.code = ' ';
    expect(checkRoutes([a])).toMatchObject([{ level: 'error', message: expect.stringContaining('without a code') }]);
    cp.code = ' padded ';
    expect(checkRoutes([a])).toMatchObject([{ level: 'error', message: expect.stringContaining('whitespace') }]);
  });

  it('finds absent locale keys, missing checkpoint names and blank lines in nested arrays', () => {
    const a = story();
    Reflect.deleteProperty(a.chapters[0]!.title, 'de');
    Reflect.deleteProperty(a, 'meetingPoint');
    Reflect.deleteProperty(a.chapters[1]!.checkpoint, 'name');
    a.chapters[2]!.story.ar[0] = '  ';
    a.chapters[3]!.walk![0]!.text.nl = '';
    const issues = checkRoutes([a]);
    expect(issues).toHaveLength(5);
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ where: 'meetingPoint' }),
      expect.objectContaining({ where: 'chapters[0].title', message: 'Missing text in DE.' }),
      expect.objectContaining({ where: expect.stringMatching(/^chapters\[1\].*name$/) }),
      expect.objectContaining({ where: 'chapters[2].story', message: 'Empty text in AR.' }),
      expect.objectContaining({ where: 'chapters[3].walk[0].text', message: 'Empty text in NL.' }),
    ]));
  });

  it('distinguishes a missing Dutch lookup from a correctly translated identical proper name', () => {
    const prior = [...missingTranslations.nl!];
    try {
      const title = localize<Localized>({ en: 'intentionally missing fixture', de: 'Test', ar: 'اختبار' });
      const place = localize<Localized>({ en: 'Heidelberg', de: 'Heidelberg', ar: 'هايدلبرغ' });
      expect(checkTextsForPublication('test', { title, place })).toMatchObject([
        { level: 'error', where: 'title', message: expect.stringContaining('English fallback') },
      ]);
    } finally { missingTranslations.nl = prior; }
  });
});
