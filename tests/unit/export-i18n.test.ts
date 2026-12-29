import { expect, it, vi } from 'vitest';
import { GET } from '@/app/[locale]/(site)/account/export/route';
import { locales } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';

const { isAdminConfigured } = vi.hoisted(() => ({ isAdminConfigured: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ isAdminConfigured }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
}));

it.each(locales)('localizes a failed download in %s without changing machine error codes', async locale => {
  const t = getDictionary(locale).account;
  const get = (accept: string) => GET(new Request('https://example.invalid/' + locale + '/account/export', {
    headers: { accept },
  }), { params: Promise.resolve({ locale }) });
  for (const available of [false, true]) {
    isAdminConfigured.mockReturnValue(available);
    const response = await get('text/html,application/xhtml+xml');
    expect(response.status).toBe(available ? 401 : 503);
    expect(response.headers.get('Content-Language')).toBe(locale);
    expect(await response.text()).toBe(available ? t.exportSignIn : t.exportUnavailable);
    const api = await get('application/json');
    expect(api.status).toBe(response.status);
    expect(await api.json()).toEqual({ error: available ? 'sign in required' : 'unavailable' });
  }
});
