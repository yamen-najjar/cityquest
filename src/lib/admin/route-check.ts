import type { Guidance } from '../../i18n/admin-diagnostics';
import { fieldReviewIssue } from '../../content/route-status';
import { usedFallback } from '../../content/translations';
import type { Adventure, Checkpoint } from '../../content/types';
import { locales } from '../../i18n/config';

export type RouteIssue = { slug: string; level: 'error' | 'warning'; where: string; message: string; action: Guidance };
type Report = (where: string, message: string, action: Guidance) => void;

function validText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

// Even an entire missing map must be reported for core route fields.
function requireTextMap(value: unknown, path: string, report: Report) {
  if (!value || typeof value !== 'object' || !locales.some(l => Object.hasOwn(value, l))) {
    report(path, 'Missing localized text.', 'translation');
  }
}

// A partially translated object must not disappear just because a key is
// missing. Walk all nested texts, including scenes, variants and walk narration.
function checkTexts(value: unknown, path: string, report: Report) {
  if (Array.isArray(value)) {
    value.forEach((v, i) => checkTexts(v, path + '[' + i + ']', report));
    return;
  }
  if (!value || typeof value !== 'object') return;
  const obj = value as Record<string, unknown>;
  if (locales.some(l => Object.hasOwn(obj, l))) {
    const list = locales.some(l => Array.isArray(obj[l]));
    for (const l of locales) {
      const v = obj[l];
      if (usedFallback(obj, l)) report(path, 'Missing ' + l.toUpperCase() + ' translation: English fallback.', 'translation');
      else if (v == null) report(path, 'Missing text in ' + l.toUpperCase() + '.', 'translation');
      else if (list ? !Array.isArray(v) || !v.length || !v.every(validText) : !validText(v)) {
        report(path, 'Empty text in ' + l.toUpperCase() + '.', 'translation');
      }
    }
    return;
  }
  for (const [k, child] of Object.entries(obj)) checkTexts(child, path ? path + '.' + k : k, report);
}

function coordinates(value: Checkpoint['coordinates'], required: boolean, at: string, report: Report) {
  if (value === undefined) {
    if (required) report(at, 'Missing coordinates for a GPS or non-simulated stop.', 'coordinates');
    return;
  }
  if (!value || !Number.isFinite(value.lat) || Math.abs(value.lat) > 90 ||
      !Number.isFinite(value.lng) || Math.abs(value.lng) > 180) {
    report(at, 'Expected finite latitude [-90, 90] and longitude [-180, 180].', 'coordinates');
  }
}

// QR matching follows QrScanner: surrounding whitespace is trimmed from the
// scanned payload, not the configured code. Case is significant. Never print codes.
export function checkRoutes(stories: readonly Adventure[]): RouteIssue[] {
  const issues: RouteIssue[] = [];
  const codes = new Map<string, { slug: string; where: string }>();
  // A draft must not block an already published route, even when it comes first.
  const ordered = [...stories].sort((a, b) => Number(a.status === 'draft') - Number(b.status === 'draft'));
  for (const a of ordered) {
    const { slug } = a;
    const level = a.status === 'draft' ? 'warning' : 'error';
    const report: Report = (where, message, action) => issues.push({ slug, level, where, message, action });
    checkTexts(a, '', report);
    if (a.fieldReview !== undefined) {
      const issue = fieldReviewIssue(a);
      if (issue) report('fieldReview', issue, 'review');
    }
    for (const key of ['title', 'meetingPoint', 'accessibility'] as const) requireTextMap(a[key], key, report);
    if (!a.chapters.length) report('chapters', 'No route checkpoints.', 'checkpoint');
    a.chapters.forEach((chapter, i) => {
      const path = 'chapters[' + i + ']';
      for (const key of ['title', 'story'] as const) requireTextMap(chapter[key], path + '.' + key, report);
      const cp = chapter.checkpoint;
      const at = path + '.checkpoint (' + chapter.id + ')';
      if (!cp) return report(at, 'Missing checkpoint.', 'checkpoint');
      requireTextMap(cp.name, at + '.name', report);
      if (!Array.isArray(cp.verification)) return report(at + '.verification', 'Missing verification methods.', 'checkpoint');
      coordinates(cp.coordinates, !cp.simulated || cp.verification.includes('gps'), at + '.coordinates', report);
      if (!cp.verification.includes('qr')) return;
      const where = at + '.code';
      const code = typeof cp.code === 'string' ? cp.code.trim() : '';
      if (!code) return report(where, 'QR verification enabled without a code.', 'invalidQR');
      if (code !== cp.code) report(where, 'Remove surrounding whitespace from the QR code.', 'invalidQR');
      const first = codes.get(code);
      if (first) report(where, 'Duplicate QR; first used at ' + first.slug + ' ' + first.where + '.', 'duplicateQR');
      else codes.set(code, { slug, where });
    });
  }
  return issues;
}

// Standalone content such as the home-only mini case has translations but no
// physical route. Do not invent a checkpoint or require GPS or QR for it.
export function checkTextsForPublication(slug: string, content: unknown): RouteIssue[] {
  const issues: RouteIssue[] = [];
  checkTexts(content, '', (where, message, action) => issues.push({ slug, level: 'error', where, message, action }));
  return issues;
}
