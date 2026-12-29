import 'server-only';
import { cookies } from 'next/headers';
import { isLocale, type Locale } from '@/i18n/config';
import { adminText } from '@/i18n/admin';

export const adminCookie = 'cq_admin_locale';

export async function adminLanguage() {
  const jar = await cookies();
  const choice = jar.get(adminCookie)?.value;
  const site = jar.get('cq_locale')?.value;
  const locale: Locale = isLocale(choice) ? choice : isLocale(site) ? site : 'en';
  return { locale, t: adminText(locale) };
}
