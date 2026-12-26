import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { dirOf, type Locale } from '../../src/i18n/config';
import { fmt, getDictionary } from '../../src/i18n/dictionary';

const app = 'http://127.0.0.1:3100';
const mailbox = 'http://127.0.0.1:55624';
const auth = 'http://127.0.0.1:55621';

const emailText = {
  nl: ['Inloggen bij CityQuest', 'in dezelfde browser', 'niet aangevraagd'],
  de: ['Bei CityQuest anmelden', 'in dem Browser', 'nicht angefordert'],
  en: ['Sign in to CityQuest', 'in the same browser', 'didn’t request'],
  ar: ['تسجيل الدخول إلى CityQuest', 'في المتصفح نفسه', 'إذا لم تطلب'],
} satisfies Record<Locale, [string, string, string]>;

// Find only our own fixture; the link itself is opened in the actual Mailpit reader.
async function messageId(request: APIRequestContext, address: string, previous: string) {
  let id = '';
  await expect.poll(async () => {
    const response = await request.get(mailbox + '/api/v1/search', { params: { query: 'to:' + address } });
    const data = await response.json() as { messages: { ID: string }[] };
    id = data.messages.find(m => m.ID !== previous)?.ID ?? '';
    return Boolean(id);
  }, { timeout: 12_000 }).toBe(true);
  return id;
}

async function localOnly(context: BrowserContext) {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return [app, auth, mailbox].includes(origin) ? route.continue() : route.abort();
  });
}

async function openEmail(page: Page, request: APIRequestContext, locale: Locale, address: string, previous = '') {
  const account = getDictionary(locale).account;
  const path = '/' + locale + '/account';
  await page.goto(app + path);
  await page.getByLabel(account.emailLabel).fill(address);
  await page.getByRole('button', { name: account.sendLink }).click();
  await expect(page.getByRole('heading', { name: account.sentTitle })).toBeVisible();
  await expect(page.getByText(fmt(account.sentText, { email: address }))).toBeVisible();

  const id = await messageId(request, address, previous);
  await page.goto(mailbox + '/view/' + encodeURIComponent(id));
  // Mailpit hides the subject list on narrow screens. Read the actual message header below.
  const mail = page.frameLocator('iframe').first();
  const [heading, browserHint, ignore] = emailText[locale];
  await expect(mail.getByRole('heading', { name: heading })).toBeVisible();
  await expect(mail.locator('body')).toContainText(browserHint);
  await expect(mail.locator('body')).toContainText(ignore);
  const cta = mail.getByRole('link', { name: account.signInTitle, exact: true });
  await expect(cta).toBeVisible();
  expect(await cta.evaluate(a => {
    const link = new URL((a as HTMLAnchorElement).href);
    return link.origin + link.pathname;
  })).toBe(auth + '/auth/v1/verify');
  const message = await request.get(mailbox + '/api/v1/message/' + encodeURIComponent(id));
  const { HTML, Text, Subject } = await message.json() as { HTML: string; Text: string; Subject: string };
  expect(Subject).toBe('CityQuest | ' + account.signInTitle);
  expect(HTML.includes('lang="' + locale + '" dir="' + dirOf(locale) + '"')).toBe(true);
  expect(Text.includes(heading)).toBe(true);
  expect(Text.includes(browserHint)).toBe(true);

  async function clickMail() {
    const [opened] = await Promise.all([page.context().waitForEvent('page'), cta.click()]);
    await opened.waitForURL(url => url.pathname === path);
    expect(new URL(opened.url()).origin).toBe(app);
    await expect(opened.locator('html')).toHaveAttribute('lang', locale);
    await expect(opened.locator('html')).toHaveAttribute('dir', dirOf(locale));
    await expect(opened.getByRole('heading', { name: account.title, level: 1 })).toBeVisible();
    return opened;
  }

  return { id, clickMail, account };
}

async function signIn(page: Page, request: APIRequestContext, locale: Locale, address: string, previous = '') {
  const { id, clickMail, account } = await openEmail(page, request, locale, address, previous);
  const signedIn = await clickMail();
  await expect(signedIn.getByText(account.signedInAs, { exact: true })).toBeVisible();
  await expect(signedIn.getByText(address, { exact: true })).toBeVisible();
  await signedIn.reload();
  await expect(signedIn.getByText(account.signedInAs, { exact: true })).toBeVisible();
  await signedIn.getByRole('button', { name: account.signOut, exact: true }).click();
  await expect(signedIn.getByRole('heading', { name: account.signInTitle, exact: true })).toBeVisible();
  await signedIn.reload();
  await expect(signedIn.getByLabel(account.emailLabel)).toBeVisible();
  await signedIn.close();

  // An ordinary second click after logout must not revive the session.
  const used = await clickMail();
  await expect(used.getByText(account.callbackError, { exact: true })).toBeVisible();
  await expect(used.getByLabel(account.emailLabel)).toBeVisible();
  await used.close();
  return id;
}

const languages = ['nl', 'en', 'de', 'ar'] as const;
for (const locale of languages) {
  test('local sign-in email, account, logout and used link: ' + locale, async ({ page, context, request, isMobile }) => {
    test.setTimeout(60_000);
    if (isMobile) await page.setViewportSize({ width: 360, height: 760 });
    await localOnly(context);
    const address = 'cq-language-' + crypto.randomUUID() + '@example.invalid';
    const id = await signIn(page, request, locale, address);
    // An existing user changes languages. The email must follow this login, not signup metadata.
    if (locale === 'nl') {
      // Supabase sends one email per address per second (max_frequency in config.toml). A fast machine
      // finishes the first round within that second, and the second request is then refused.
      await page.waitForTimeout(1_100);
      await signIn(page, request, 'ar', address, id);
    }
  });
}

// Keep each browser's original session so an expired link is not confused with
// a missing browser cookie. Only the disposable project has a short lifetime.
test('unopened emails expire in all four languages', async ({ browser, request, isMobile }) => {
  test.setTimeout(100_000);
  const contexts: BrowserContext[] = [];
  try {
    const messages = await Promise.all(languages.map(async locale => {
      const context = await browser.newContext({ isMobile, viewport: { width: isMobile ? 360 : 1280, height: 760 } });
      contexts.push(context);
      await localOnly(context);
      return openEmail(await context.newPage(), request, locale, 'cq-expiry-' + crypto.randomUUID() + '@example.invalid');
    }));
    await new Promise(resolve => setTimeout(resolve, (Number(process.env.CQ_LOGIN_EXPIRY) + 2) * 1000));
    for (const { clickMail, account } of messages) {
      const expired = await clickMail();
      await expect(expired.getByText(account.callbackError, { exact: true })).toBeVisible();
      await expect(expired.getByLabel(account.emailLabel)).toBeVisible();
    }
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
