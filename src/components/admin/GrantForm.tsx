'use client';
import { useActionState, useEffect, useState } from 'react';
import { adminText } from '@/i18n/admin';
import type { Locale } from '@/i18n/config';
import { grantAction } from '@/app/admin/access/actions';

export function GrantForm({ locale, adventures }: { locale: Locale; adventures: { slug: string; title: string }[] }) {
  const t = adminText(locale);
  const [state, action, pending] = useActionState(grantAction, null);
  // React 19 resets the form after an action; keep the email controlled so it survives an error.
  const [email, setEmail] = useState('');
  // Clear it once a grant succeeds; keep it on an error so it can be corrected.
  useEffect(() => {
    if (state?.ok) setEmail('');
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-3 px-3 py-2">
      <div>
        <label htmlFor="g-email" className="mb-1.5 block text-[0.74rem] uppercase tracking-[0.06em] text-ivory-mute">
          {t.playerEmail}
        </label>
        <input
          id="g-email"
          name="email"
          type="email"
          required
          placeholder="name@example.com"
          className="field"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="g-adv" className="mb-1.5 block text-[0.74rem] uppercase tracking-[0.06em] text-ivory-mute">
          {t.adventure}
        </label>
        <select id="g-adv" name="adventure" className="field" defaultValue={adventures[0]?.slug}>
          {adventures.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.title}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-gold" disabled={pending}>
        {pending ? t.granting : t.grant}
      </button>
      <p role="status" className={`text-sm ${state ? (state.ok ? 'text-success' : 'text-danger') : 'text-ivory-mute'}`}>
        {state ? t[state.message] : t.mustLogin}
      </p>
    </form>
  );
}
