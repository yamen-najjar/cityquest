import { createHash } from 'node:crypto';
import { locales } from '../i18n/config';
import { getPresentation, presentedSlugs } from './presentation';
import type { Adventure, Localized } from './types';

// Server/CLI only. Bump this prefix when changing which fields form the reviewed route.
// Construct every object explicitly: authoring key order must not affect the result.
const prefix = 'route-v1:';
export function isRouteVersion(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(prefix) && /^[0-9a-f]{64}$/.test(value.slice(prefix.length));
}

const languages = [...locales].sort();
const translated = (value: Localized<string | string[]>) => languages.map(l => [l, value?.[l]]);
const point = (p?: { lat: number; lng: number }) => p ? [p.lat, p.lng] : null;

/** A change detector, not a signature. Never log the input: it includes the exact QR payloads. */
export function routeVersion(a: Adventure): string | null {
  if (!presentedSlugs.includes(a.slug) || !Array.isArray(a.chapters) || !a.chapters.length ||
      a.chapters.some(c => !c?.checkpoint || !Array.isArray(c.checkpoint.verification) ||
        (c.walk !== undefined && !Array.isArray(c.walk)))) return null;

  const p = getPresentation(a.slug);
  const route = {
    slug: a.slug,
    city: a.city,
    distanceKm: a.distanceKm,
    meetingPoint: translated(a.meetingPoint),
    accessibility: translated(a.accessibility),
    instructions: translated(a.instructions),
    start: {
      realPlaces: p.realPlaces,
      name: translated(p.start),
      line: translated(p.startLine),
      point: point(p.coordinates),
      place: p.coordinates ? translated(p.coordinates.place) : null,
    },
    stops: a.chapters.map(({ id, checkpoint: cp, walk }) => ({
      chapter: id,
      id: cp.id,
      name: translated(cp.name),
      simulated: cp.simulated,
      point: point(cp.coordinates),
      mapPosition: [cp.mapPosition?.x, cp.mapPosition?.y],
      code: cp.code ?? null,
      methods: [...cp.verification].sort(),
      walk: (walk ?? []).map(line => translated(line?.text)),
    })),
  };
  return prefix + createHash('sha256').update(JSON.stringify(route)).digest('hex');
}
