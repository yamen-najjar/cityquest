'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { adminText } from '@/i18n/admin';
import type { Locale } from '@/i18n/config';

export function AdminNav({ locale }: { locale: Locale }) {
  const t = adminText(locale);
  const links = [
    { href: '/admin', label: t.overview },
    { href: '/admin/adventures', label: t.adventures },
    { href: '/admin/content', label: t.contentCheck },
    { href: '/admin/access', label: t.accessOrders },
    { href: '/admin/players', label: t.players },
    { href: '/admin/newsletter', label: t.newsletter },
  ];
  const pathname = usePathname();
  return (
    <nav aria-label={t.console} className="flex w-full min-w-0 gap-1 overflow-x-auto px-2 md:flex-col md:px-3">
      {links.map((l) => {
        const active = l.href === '/admin' ? pathname === '/admin' : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={`whitespace-nowrap rounded-[10px] px-3 py-2.5 text-sm transition ${
              active
                ? 'bg-gold/10 text-gold-soft shadow-[inset_0_0_0_1px_rgba(221,182,106,.25)]'
                : 'text-ivory-dim hover:bg-white/5 hover:text-ivory'
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
