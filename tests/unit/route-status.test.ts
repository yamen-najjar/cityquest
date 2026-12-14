import { expect, test } from 'vitest';
import { adventures } from '@/content/adventures';
import { routeVersion } from '@/content/route-version.server';
import { routeLabels, routeNotes, routeStatus } from '@/content/route-status';
import { locales } from '@/i18n/config';
import { checkRoutes } from '@/lib/admin/route-check';
import { listings, mini } from '@/lib/listings';

test('today’s listings are three digital demos and a home case, even after a clean data check', () => {
  expect(checkRoutes(adventures)).toEqual([]);
  expect(listings.map(a => [a.slug, routeStatus(a)])).toEqual([
    ['marktbel', 'home'], ['lost-manuscript', 'digital'], ['neckar-ring', 'digital'], ['het-duivelshuis', 'digital'],
  ]);
  expect(routeStatus({ slug: 'future-case' })).toBe('digital');
  expect(routeStatus(mini)).toBe('home');
});

test('only explicit review of all stops in order can label a published route as field-tested', () => {
  const a = structuredClone(adventures[0]!);
  for (const chapter of a.chapters) chapter.checkpoint.simulated = false;
  expect(routeStatus(a)).toBe('digital');
  a.isDemo = false;
  expect(routeStatus(a)).toBe('digital');
  a.fieldReview = { approved: true, version: routeVersion(a)!, stops: a.chapters.map(c => c.checkpoint.id) };
  expect(routeStatus(a)).toBe('tested');
  expect(checkRoutes([a])).toEqual([]);
  expect(routeLabels.tested.nl).toBe('Ter plekke getest');
  expect(routeStatus({ ...a, status: 'draft' })).toBe('digital');
  expect(routeStatus({ ...a, chapters: [] })).toBe('digital');
  expect(routeStatus({ ...a, chapters: [...a.chapters].reverse() })).toBe('digital');
  a.chapters[0]!.checkpoint.simulated = true;
  expect(routeStatus(a)).toBe('digital');
  expect(checkRoutes([a])).toMatchObject([{ level: 'error', where: 'fieldReview' }]);
  a.chapters[0]!.checkpoint.simulated = false;
  a.fieldReview.stops.pop();
  expect(routeStatus(a)).toBe('digital');
  // Even an exact match is not a review if multiple stops use the same ID.
  a.chapters[1]!.checkpoint.id = a.chapters[0]!.checkpoint.id;
  a.fieldReview.stops = a.chapters.map(c => c.checkpoint.id);
  a.fieldReview.version = routeVersion(a)!;
  expect(routeStatus(a)).toBe('digital');
});

test('every language distinguishes at-home, digital and field-tested cases in words', () => {
  for (const locale of locales) {
    expect(new Set(Object.values(routeLabels).map(label => label[locale].trim())).size).toBe(3);
    for (const note of Object.values(routeNotes)) expect(note[locale].trim()).not.toBe('');
  }
});
