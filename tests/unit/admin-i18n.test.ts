import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminText } from '@/i18n/admin';
import { issueGuidance } from '@/i18n/admin-diagnostics';
import { locales } from '@/i18n/config';
import { adminCookie, adminLanguage } from '@/lib/admin/locale';
import { chooseAdminLanguage } from '@/app/admin/language';
import { checkRoutes } from '@/lib/admin/route-check';
import { allAdventures } from '@/content/adventures';

const { requireAdmin, jar } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  jar: { get: vi.fn(), set: vi.fn() },
}));
vi.mock('next/headers', () => ({ cookies: async () => jar }));
vi.mock('@/lib/admin/access', () => ({ requireAdmin }));

describe('admin languages', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('uses the public preference until the admin chooses a valid override', async () => {
    expect((await adminLanguage()).locale).toBe('en');
    jar.get.mockImplementation(key => ({ value: key === adminCookie ? 'invalid' : 'nl' }));
    expect((await adminLanguage()).locale).toBe('nl');
    jar.get.mockImplementation(key => ({ value: key === adminCookie ? 'ar' : 'nl' }));
    expect((await adminLanguage()).locale).toBe('ar');
  });

  it('requires an admin, validates the requested locale and only sets the admin cookie', async () => {
    const data = new FormData();
    data.set('locale', 'de');
    requireAdmin.mockRejectedValueOnce(new Error('not authorized'));
    await expect(chooseAdminLanguage(data)).rejects.toThrow('not authorized');
    expect(jar.set).not.toHaveBeenCalled();
    data.set('locale', 'fr');
    await chooseAdminLanguage(data);
    expect(jar.set).not.toHaveBeenCalled();
    data.set('locale', 'de');
    await chooseAdminLanguage(data);
    expect(requireAdmin).toHaveBeenCalledTimes(3);
    expect(jar.set).toHaveBeenCalledExactlyOnceWith(adminCookie, 'de', expect.objectContaining({
      path: '/admin', httpOnly: true, sameSite: 'lax',
    }));
  });

  it.each(locales)('has complete controls and guidance in %s, including invalid GPS, QR and translations', locale => {
    const t = adminText(locale);
    expect(Object.keys(t)).toEqual(Object.keys(adminText('en')));
    for (const [key, value] of Object.entries(t)) expect(value.trim(), key).not.toBe('');
    const a = structuredClone(allAdventures[0]!);
    a.title.nl = '';
    const stop = a.chapters[0]!.checkpoint;
    delete stop.coordinates;
    delete stop.code;
    stop.verification = ['gps', 'qr'];
    const issues = checkRoutes([a]);
    expect(issues.map(i => i.action)).toEqual(expect.arrayContaining(['translation', 'coordinates', 'invalidQR']));
    for (const issue of issues) {
      expect(issueGuidance(issue, locale)).not.toBe('');
      if (locale !== 'en') expect(issueGuidance(issue, locale)).not.toBe(issueGuidance(issue, 'en'));
    }
  });
});
