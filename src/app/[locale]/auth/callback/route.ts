import { NextResponse } from 'next/server';
import { isLocale, defaultLocale } from '@/i18n/config';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

// Next's internal request URL may differ from the browser origin (for example
// localhost vs 127.0.0.1). A validated, root-relative Location keeps the session
// cookie on the same host without having to reconstruct a public origin.
function accountRedirect(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } });
}

/**
 * Where the magic link lands. Supabase appends a one-time `code`; we exchange it for a session (the
 * cookies are written on the redirect response) and send the player on to `next`. An invalid or expired
 * link goes back to the account page with an error flag.
 */
export async function GET(req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : defaultLocale;
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  // Resolve `next` against our origin and accept it only if it stays on this origin and points at a
  // localized path. This rejects `//evil.com` and `/\evil.com`, which both slip past a bare startsWith('/').
  const target = new URL(url.searchParams.get('next') ?? '', url.origin);
  const safeNext =
    target.origin === url.origin && /^\/(de|en|nl|ar)(\/|$)/.test(target.pathname) ? target.pathname + target.search : `/${locale}/account`;

  if (code && isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return accountRedirect(safeNext);
    } catch { /* Show the localized callback error below if the service is unreachable. */ }
  }

  return accountRedirect(`/${locale}/account?error=callback`);
}
