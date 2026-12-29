'use client';

import { useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionary';
import { fmt } from '@/i18n/fmt';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignInForm({ locale, t }: { locale: Locale; t: Dictionary['account'] }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError(t.invalidEmail);
      setStatus('error');
      return;
    }
    if (!isSupabaseConfigured()) {
      setError(t.unavailable);
      setStatus('error');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      const supabase = createClient();
      // The callback already defaults to this locale’s account. The email also uses its path.
      const emailRedirectTo = `${window.location.origin}/${locale}/auth/callback`;
      const result = await supabase.auth.signInWithOtp({ email: value, options: { emailRedirectTo } });
      if (!result.error) {
        setStatus('sent');
        return;
      }
    } catch { /* a connection failure uses the same translated retry message */ }
    setError(t.sendError);
    setStatus('error');
  }

  if (status === 'sent') {
    return (
      <div className="card p-8">
        <h2 className="font-display text-2xl font-semibold text-gold">{t.sentTitle}</h2>
        <p className="mt-3 text-ivory-dim">{fmt(t.sentText, { email: email.trim() })}</p>
        <button
          type="button"
          className="btn-ghost mt-6"
          onClick={() => {
            setStatus('idle');
            setEmail('');
          }}
        >
          {t.resend}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card p-8" noValidate>
      <h2 className="font-display text-2xl font-semibold">{t.signInTitle}</h2>
      <p className="mt-2 text-sm text-ivory-dim">{t.signInText}</p>
      <label htmlFor="signin-email" className="mt-6 block text-sm font-medium">
        {t.emailLabel}
      </label>
      <input
        id="signin-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (status === 'error') setStatus('idle');
        }}
        placeholder={t.emailPlaceholder}
        aria-invalid={status === 'error' || undefined}
        aria-describedby={error ? 'signin-error' : undefined}
        className="mt-2 w-full rounded-xl border border-ivory-mute/65 bg-navy-800 px-4 py-3 text-ivory focus:border-gold"
        dir="ltr"
      />
      {error && (
        <p id="signin-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" className="btn-gold mt-5 w-full" disabled={status === 'sending'}>
        {status === 'sending' ? t.sending : t.sendLink}
      </button>
    </form>
  );
}
