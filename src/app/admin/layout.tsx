import type { Metadata } from 'next';
import '../globals.css';
import { AdminNav } from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/admin/access';
import { arabic, display, sans } from '@/lib/fonts';
import { adminLanguage } from '@/lib/admin/locale';
import { dirOf, locales, localeNames } from '@/i18n/config';
import { chooseAdminLanguage } from './language';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await adminLanguage();
  return {
    title: { default: 'CityQuest · ' + t.console, template: '%s · CityQuest' },
    robots: { index: false, follow: false },
    icons: { icon: '/icon.svg' },
  };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Non-admins (signed out, or without an admin_users row) get a 404 here, so the console stays hidden.
  const user = await requireAdmin();
  const { locale, t } = await adminLanguage();

  return (
    <html lang={locale} dir={dirOf(locale)} className={`${display.variable} ${sans.variable} ${arabic.variable}`}>
      <body className="min-h-dvh bg-navy font-sans text-ivory antialiased">
        <div className="grid min-h-dvh md:grid-cols-[248px_minmax(0,1fr)]">
          <aside className="flex min-w-0 flex-wrap items-center gap-2 border-b border-white/10 py-3 md:flex-col md:items-stretch md:gap-5 md:border-b-0 md:border-e md:py-5">
            <div className="flex items-center gap-2 px-4 md:px-5">
              <span className="grid size-[30px] place-items-center rounded-[9px] bg-gradient-to-br from-gold-soft to-gold-deep font-display font-bold text-navy">
                C
              </span>
              <span className="leading-tight">
                <b className="font-display text-[1.05rem] font-semibold">CityQuest</b>
                <span className="hidden text-[0.68rem] uppercase tracking-[0.12em] text-ivory-mute md:block">
                  {t.console}
                </span>
              </span>
            </div>
            <form action={chooseAdminLanguage} aria-label={t.language} className="flex flex-wrap gap-1 px-3">
              {locales.map(l => (
                <button key={l} type="submit" name="locale" value={l} lang={l} title={localeNames[l]}
                  aria-label={localeNames[l]} aria-pressed={locale === l}
                  className="min-h-11 min-w-11 rounded-md border border-white/20 text-sm aria-pressed:border-gold aria-pressed:text-gold">
                  {l === 'ar' ? 'ع' : l.toUpperCase()}
                </button>
              ))}
            </form>
            <AdminNav locale={locale} />
            <div className="ms-auto hidden border-t border-white/5 px-5 pt-4 text-[0.78rem] text-ivory-mute md:mt-auto md:ms-0 md:block">
              {t.signed}
              <br />
              <b className="break-all font-semibold text-ivory-dim" dir="ltr">
                {user.email}
              </b>
              <br />
              {t.admin}
            </div>
          </aside>
          <main className="min-w-0 [overflow-wrap:anywhere] px-4 pb-16 sm:px-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
