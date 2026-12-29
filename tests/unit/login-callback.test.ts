import { expect, it, vi } from 'vitest';
import { locales } from '@/i18n/config';
import { GET } from '@/app/[locale]/auth/callback/route';

const { exchange } = vi.hoisted(() => ({ exchange: vi.fn() }));
vi.mock('@/lib/supabase/config', () => ({ isSupabaseConfigured: () => true }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession: exchange } }),
}));

it.each(locales)('keeps the original host and %s on success, expired links and interrupted exchanges', async locale => {
  const path = '/' + locale;
  const callback = (search = '') => GET(new Request('http://localhost:3100' + path + '/auth/callback' + search), {
    params: Promise.resolve({ locale }),
  });
  const result = async (search: string, destination: string) => {
    const response = await callback(search);
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe(path + destination);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  };
  exchange.mockResolvedValueOnce({ error: null });
  await result('?code=local-fixture', '/account');
  exchange.mockResolvedValueOnce({ error: null });
  await result('?code=local-fixture&next=' + encodeURIComponent(path + '/account'), '/account');
  await result('?error=access_denied&error_code=otp_expired', '/account?error=callback');
  exchange.mockRejectedValueOnce(new Error('offline'));
  await result('?code=local-fixture', '/account?error=callback');
});
