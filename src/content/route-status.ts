import type { RouteStatus } from './route-labels';
import { isRouteVersion, routeVersion } from './route-version.server';
import type { Adventure } from './types';

export { routeLabels, routeNotes, type RouteStatus } from './route-labels';

// One decision for the server-rendered catalogue, the game and the publication check.
// The client receives the outcome, not a separate implementation of the digest.
export function fieldReviewIssue(a: Adventure): string | null {
  const review = a.fieldReview;
  if (review?.approved !== true || a.status !== 'published') {
    return 'Outdoor approval requires a published route and explicit field review.';
  }
  const { stops, version } = review;
  if (!Array.isArray(a.chapters) || !Array.isArray(stops) || !stops.length ||
      stops.length !== a.chapters.length || new Set(stops).size !== stops.length ||
      a.chapters.some((c, i) => c?.checkpoint?.simulated !== false ||
        typeof stops[i] !== 'string' || !stops[i].trim() || stops[i] !== c.checkpoint.id)) {
    return 'Outdoor approval requires all non-simulated stops, once each, in the reviewed order.';
  }
  if (!isRouteVersion(version)) {
    return 'Missing or invalid field review version. Remove fieldReview and review the full route on site.';
  }
  if (version !== routeVersion(a)) {
    return 'Route changed since field review. Remove fieldReview, check the route on site again and record fresh approval.';
  }
  return null;
}

export function routeStatus(a: Adventure | { slug: string }): RouteStatus {
  if (a.slug === 'marktbel') return 'home';
  return 'chapters' in a && fieldReviewIssue(a) === null ? 'tested' : 'digital';
}
