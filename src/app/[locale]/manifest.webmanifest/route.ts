import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dirOf, isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';

// Preserve the original app identity and offline start URL across all four manifests.
export const dynamic = 'force-static';
export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response(null, { status: 404 });
  const base = JSON.parse(readFileSync(join(process.cwd(), 'public/manifest.webmanifest'), 'utf8'));
  return Response.json({ ...base, lang: locale, dir: dirOf(locale), description: getDictionary(locale).meta.description },
    { headers: { 'Content-Type': 'application/manifest+json' } });
}
