'use server';

import { cookies } from 'next/headers';
import { isLocale } from '@/i18n/config';
import { requireAdmin } from '@/lib/admin/access';
import { adminCookie } from '@/lib/admin/locale';

export async function chooseAdminLanguage(data: FormData) {
  await requireAdmin();
  const locale = String(data.get('locale') ?? '');
  if (!isLocale(locale)) return;
  (await cookies()).set(adminCookie, locale, { path: '/admin', sameSite: 'lax', httpOnly: true, maxAge: 31536000 });
}
