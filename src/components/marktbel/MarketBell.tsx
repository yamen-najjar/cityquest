'use client';

import { RouteBadge } from '@/components/RouteBadge';
import { routeStatus, type RouteStatus } from '@/content/route-status';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useDuo } from './useDuo';
import { turn } from '@/lib/marktbel-duo';
import { bell, puzzles, duo } from '@/content/marktbel';
import { locales, localeNames, type Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionary';
import { gradeWithPack, type AnswerPack } from '@/lib/engine/answer-pack';
import { miniKey, parseMini } from '@/lib/marktbel-solo';
import { askWorker, recordDownload, type Step } from '@/lib/warm-page';

type Props = { nextCase?: { title: string; route: RouteStatus }; locale: Locale; pack: AnswerPack; offline: Dictionary['game']['offline']; back: string };
const stalls = ['flowers', 'bread', 'cheese'];

function NextCase({ locale, title, route }: { locale: Locale } & NonNullable<Props['nextCase']>) {
  const [online, setOnline] = useState(false);
  useEffect(() => {
    const refresh = () => setOnline(navigator.onLine);
    refresh();
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, []);
  return (
    <aside className="space-y-3 border-t border-gold/30 pt-5">
      <h3 className="eyebrow">{bell.next[locale]}</h3>
      <RouteBadge status={route} locale={locale} />
      {route === 'digital' && <p className="text-ivory-dim">{bell.nextNote[locale]}</p>}
      <div role="status">
        {online ? (
          <Link className="btn-gold max-w-full whitespace-normal text-center" prefetch={false}
            href={`/${locale}/adventures/het-duivelshuis`}>{title}</Link>
        ) : <p><strong>{title}</strong> · {bell.reconnect[locale]}</p>}
      </div>
    </aside>
  );
}

function Download({ t, version }: { t: Props['offline']; version: string }) {
  const [state, set] = useState<'idle' | 'ready' | 'preparing' | 'failed'>('idle');
  const [progress, report] = useState<Step>();
  async function save() {
    set('preparing');
    report(undefined);
    try {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 30000)),
      ]);
      if (!registration?.active || !navigator.onLine) return set('failed');
      const result = await askWorker(registration.active, [], report);
      if (!result.ok || !result.files?.length) return set('failed');
      recordDownload(location.pathname, version, result.files);
      set('ready');
    } catch { set('failed'); }
  }
  return (
    <div className="mt-4 text-sm">
      <button className="btn-ghost" onClick={save} disabled={state === 'preparing'}>
        {state === 'failed' ? t.retry : state === 'ready' ? t.verify : t.download}
      </button>
      <p className="mt-2" role="status">{state === 'idle' ? '' : t[state]}</p>
      {state === 'preparing' && <progress aria-label={t.preparing} value={progress?.done} max={progress?.total ?? 1} />}
    </div>
  );
}

export function MarketBell({ locale, pack, offline, back, nextCase }: Props) {
  const key = miniKey(pack.version);
  const [solo, setSolo] = useState(-1);
  const [storage, setStorage] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const saved = parseMini(localStorage.getItem(key));
      if (saved) setSolo(saved.step);
    } catch { setStorage(false); }
  }, [key]);

  const { room, update, error, paused, restoring, available, temporary, forget, busy: pairing } = useDuo(locale);
  const step = restoring ? -1 : room ? (room.paired ? room.step : -1) : solo;
  const myTurn = !room || turn(step) === room.role;
  const puzzle = puzzles[step];
  useEffect(() => {
    setMessage('');
    if (step >= 0) title.current?.focus();
  }, [step, room?.role]);

  function advance(next: number) {
    setSolo(next);
    try { localStorage.setItem(key, JSON.stringify({ step: next, lastActiveAt: Date.now() })); } catch { setStorage(false); }
  }

  async function submit(guess: string) {
    if (busy) return;
    setBusy(true);
    try {
      if (room) {
        if (myTurn && !paused && (await update('answer', { step, guess }))?.wrong) setMessage(bell.wrong[locale]);
        return;
      }
      if ((await gradeWithPack(pack, String(step), guess))?.correct) advance(step + 1);
      else setMessage(bell.wrong[locale]);
    } catch { setMessage(bell.error[locale]); }
    finally { setBusy(false); }
  }

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl p-5 pb-20">
      <div className="flex flex-wrap justify-between gap-3 text-gold">
        <Link href={`/${locale}/cities`}>{back}</Link>
        <div className="flex flex-wrap gap-3">{locales.map((l) =>
          <a lang={l} key={l} href={`/${l}/play/marktbel${available ? '#solo' : ''}`} aria-current={locale === l ? 'page' : undefined}
            className={locale === l ? 'underline' : ''}>{localeNames[l]}</a>)}</div>
      </div>
      <header className="my-8">
        <p className="eyebrow">{bell.tag[locale]}</p>
        <h1 className="mt-2 font-display text-4xl">{bell.title[locale]}</h1>
        <p className="mt-3"><RouteBadge status={routeStatus({ slug: 'marktbel' })} locale={locale} /></p>
        <p className="mt-4 text-ivory-dim">{bell.note[locale]}</p>
      </header>
      {!storage && <p role="status">{bell.storage[locale]}</p>}
      {error && <p role="alert">{error}</p>}
      {paused && <p role="alert">{duo.lost[locale]}</p>}
      {temporary && <p role="status">{duo.temporary[locale]}</p>}
      {restoring && !paused && <p role="status">{duo.checking[locale]}</p>}
      {available ? (
        <button className="btn-ghost mb-6" onClick={() => {
          history.replaceState(history.state, '', location.pathname);
          location.reload();
        }}>{duo.resume[locale]}</button>
      ) : !room && !restoring ? (
        <details className="mb-6 rounded-xl border border-gold/40 p-4">
          <summary className="cursor-pointer py-2 font-semibold text-gold">{duo.title[locale]}</summary>
          <p className="my-4">{duo.info[locale]} {duo.remember[locale]}</p>
          <button type="button" className="btn-gold" disabled={pairing} onClick={() => void update('create')}>{duo.create[locale]}</button>
          <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(event) => {
            event.preventDefault();
            void update('join', { invite: new FormData(event.currentTarget).get('invite') });
          }}>
            <label>{duo.code[locale]}
              <input required name="invite" maxLength={24} dir="ltr" autoComplete="off" spellCheck={false}
                className="mt-2 block w-full rounded-lg border border-gold/60 bg-navy p-3" />
            </label>
            <button disabled={pairing} className="btn-ghost">{duo.join[locale]}</button>
          </form>
        </details>
      ) : (
        <section className="mb-6 space-y-3 rounded-xl border border-gold/40 p-4">
          {room && <>
            <h2 className="text-xl">{duo.title[locale]}</h2>
            <p>{duo.role[locale]}: <strong>{bell[room.role][locale]}</strong></p>
            <div role="status">
              {!room.paired ? (
                <>
                  <p>{duo.wait[locale]} {duo.code[locale]}:</p>
                  <code className="select-all break-all text-xl text-gold" dir="ltr">{room.invite}</code>
                </>
              ) : puzzle ? <p>{duo.turn[locale]}: {bell[turn(step)][locale]}</p> : null}
            </div>
            <button className="btn-ghost" disabled={pairing || paused} onClick={() => void update('close')}>{duo.close[locale]}</button>
          </>}
          <details>
            <summary className="cursor-pointer py-2 text-gold">{duo.forget[locale]}</summary>
            <p className="my-3">{duo.leave[locale]}</p>
            <button type="button" className="btn-ghost" disabled={pairing} onClick={forget}>{duo.forget[locale]}</button>
          </details>
        </section>
      )}
      {restoring ? null : step === -1 ? (
        <section className="card p-6">
          <p className="mb-6 text-lg leading-relaxed">{bell.intro[locale]}</p>
          {!room && <button className="btn-gold" onClick={() => advance(0)}>{bell.start[locale]}</button>}

        </section>
      ) : puzzle ? (
        <section key={step} className="space-y-5">
          <h2 className="text-2xl" tabIndex={-1} ref={title}>{step + 1} / 3 · {puzzle.title[locale]}</h2>
          {room?.role !== 'evidence' && <div className="card p-5">
            <h3 className="eyebrow mb-2">{bell.map[locale]}</h3>
            <p>{puzzle.map[locale]}</p>
          </div>}
          {room?.role !== 'map' && <div className="border-s-2 border-gold ps-4">
            <h3 className="eyebrow mb-2">{bell.evidence[locale]}</h3>
            <p>{puzzle.evidence[locale]}</p>
          </div>}
          {!myTurn ? <p>{puzzle.question[locale]}</p> : <form onSubmit={(event) => {
            event.preventDefault();
            void submit(String(new FormData(event.currentTarget).get('answer') ?? ''));
          }}>
            <fieldset disabled={busy || paused || pairing} className="space-y-3">
              <legend className="font-semibold">{puzzle.question[locale]}</legend>
              {step === 2 ? bell.choices.map((choice, i) => (
                <label key={i} className="flex min-h-11 items-center gap-3">
                  <input required type="radio" name="answer" value={stalls[i]} />{choice[locale]}
                </label>
              )) : (
                <input required name="answer" aria-label={puzzle.question[locale]} autoComplete="off" maxLength={24}
                  className="block w-full rounded-lg border border-gold/60 bg-navy p-3" dir="ltr"
                  inputMode={step === 1 ? 'numeric' : 'text'} />
              )}
              <button className="btn-gold">{bell.check[locale]}</button>
            </fieldset>
            <p role="status" className="mt-2 text-gold">{message}</p>
          </form>}
          <details><summary className="cursor-pointer py-3">{bell.hint[locale]}</summary>{puzzle.hint[locale]}</details>
        </section>
      ) : (
        <section className="card space-y-5 p-6">
          <h2 ref={title} tabIndex={-1} className="text-3xl text-gold">{bell.end[locale]}</h2>
          <p>{bell.reveal[locale]}</p>
          {nextCase && <NextCase locale={locale} {...nextCase} />}
          {!room && <button className="btn-ghost" onClick={() => advance(0)}>{bell.again[locale]}</button>}
        </section>
      )}
      {!room && !restoring && process.env.NEXT_PUBLIC_CQ_STAGE !== 'private' && <Download t={offline} version={pack.version} />}
    </main>
  );
}
