import { expect, test, vi } from 'vitest';
import { getAdventure } from '@/content/adventures';
import * as presentation from '@/content/presentation';
import { routeStatus } from '@/content/route-status';
import { routeVersion } from '@/content/route-version.server';
import type { Adventure } from '@/content/types';
import { locales } from '@/i18n/config';
import { checkRoutes } from '@/lib/admin/route-check';

// Only this in-memory fixture has a sign-off. Never edit or approve a registered story.
function reviewed() {
  const a = structuredClone(getAdventure('het-duivelshuis')!);
  for (const { checkpoint } of a.chapters) checkpoint.simulated = false;
  a.chapters[0]!.checkpoint.code = 'fixture-original';
  a.fieldReview = { approved: true, stops: a.chapters.map(c => c.checkpoint.id), version: routeVersion(a)! };
  return a;
}

const changes: [string, (a: Adventure) => void][] = [
  ['latitude', a => { a.chapters[0]!.checkpoint.coordinates!.lat += 0.000001; }],
  ['longitude', a => { a.chapters[0]!.checkpoint.coordinates!.lng -= 0.000001; }],
  ['QR payload', a => { a.chapters[0]!.checkpoint.code = 'fixture-replacement'; }],
  ['verification methods', a => { a.chapters[0]!.checkpoint.verification = ['qr', 'manual']; }],
  ['checkpoint name', a => { a.chapters[0]!.checkpoint.name.ar += '!'; }],
  ['meeting point', a => { a.meetingPoint.nl += '!'; }],
  ['accessibility', a => { a.accessibility.en += '!'; }],
  ['walk narration', a => { a.chapters[1]!.walk![0]!.text.de += '!'; }],
  ['distance', a => { a.distanceKm = 2.5; }],
  ...locales.map((l): [string, (a: Adventure) => void] =>
    ['route instructions (' + l + ')', a => { a.instructions[l].push('!'); }]),
];

test.each(changes)('changing %s without renaming stops revokes the badge and blocks publication', (_, change) => {
  const a = reviewed();
  expect(routeStatus(a)).toBe('tested');
  change(a);
  expect(a.chapters.map(c => c.checkpoint.id)).toEqual(a.fieldReview!.stops);
  expect(routeVersion(a)).not.toBe(a.fieldReview!.version);
  expect(routeStatus(a)).toBe('digital');
  const issues = checkRoutes([a]);
  expect(issues).toMatchObject([{ level: 'error', where: 'fieldReview', message: expect.stringMatching(/changed.*on site/) }]);
  expect(JSON.stringify(issues)).not.toContain('fixture-');
});

test('the public meeting area and website directions are bound to the reviewed route too', () => {
  const a = reviewed();
  const p = structuredClone(presentation.getPresentation(a.slug));
  const get = vi.spyOn(presentation, 'getPresentation').mockReturnValue(p);
  try {
    expect(routeStatus(a)).toBe('tested');
    const before = p.startLine.nl;
    p.startLine.nl += '!';
    expect(routeStatus(a)).toBe('digital');
    p.startLine.nl = before;
    p.coordinates = { lat: 1, lng: 2, place: p.start };
    expect(routeStatus(a)).toBe('digital');
  } finally { get.mockRestore(); }
});

test('order changes invalidate even a reordered review list; missing or legacy approvals are not upgraded', () => {
  const a = reviewed();
  const version = a.fieldReview!.version;
  a.chapters.reverse();
  a.fieldReview!.stops.reverse();
  expect(routeVersion(a)).not.toBe(version);
  expect(routeStatus(a)).toBe('digital');
  a.chapters.reverse();
  a.fieldReview!.stops.reverse();
  for (const invalid of ['', 'route-v0:' + '0'.repeat(64), 'arbitrary text', version + ' ']) {
    a.fieldReview!.version = invalid;
    expect(routeStatus(a)).toBe('digital');
    expect(checkRoutes([a])[0]?.message).toContain('invalid field review version');
  }
  Reflect.deleteProperty(a.fieldReview!, 'version');
  expect(routeStatus(a)).toBe('digital');
  expect(checkRoutes([a])[0]?.where).toBe('fieldReview');
  delete a.fieldReview;
  expect(routeVersion(a)).toBe(version);
  expect(checkRoutes([a])).toEqual([]);
  expect(routeStatus(a)).toBe('digital');
  expect(a.fieldReview).toBeUndefined();
});

test('a current version alone is not consent, including in the admin check', () => {
  const a = reviewed();
  Reflect.set(a.fieldReview!, 'approved', false);
  expect(routeVersion(a)).toBe(a.fieldReview!.version);
  expect(routeStatus(a)).toBe('digital');
  expect(checkRoutes([a])).toMatchObject([{ level: 'error', where: 'fieldReview' }]);
  a.status = 'draft';
  expect(checkRoutes([a])).toMatchObject([{ level: 'warning', where: 'fieldReview' }]);
});

test('version is stable across insertion order, unrelated story edits and commercial changes', () => {
  const a = reviewed();
  const cp = a.chapters[0]!.checkpoint;
  const { lat, lng } = cp.coordinates!;
  cp.coordinates = { lng, lat };
  cp.name = { nl: cp.name.nl, ar: cp.name.ar, en: cp.name.en, de: cp.name.de };
  cp.verification.reverse();
  a.chapters[0]!.story.nl.push('A different fictional clue');
  a.description.de += '!';
  a.priceCents++;
  a.isDemo = !a.isDemo;
  expect(routeVersion(a)).toMatch(/^route-v1:[0-9a-f]{64}$/);
  expect(routeVersion(a)).toBe(a.fieldReview!.version);
  expect(routeStatus(a)).toBe('tested');
  expect(checkRoutes([a])).toEqual([]);
});
