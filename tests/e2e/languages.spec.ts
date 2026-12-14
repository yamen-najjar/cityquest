import { expect, test } from '@playwright/test';
import { locales, dirOf } from '../../src/i18n/config';
import { getDictionary } from '../../src/i18n/dictionary';
import { adventures } from '../../src/content/adventures';
import { cities } from '../../src/content/cities';
import { bell, duo } from '../../src/content/marktbel';
import { noHorizontalScroll } from './helpers';

for (const l of locales) {
  const t = getDictionary(l);
  const base = '/' + l;
  test('public pages, accessible names, errors and metadata: ' + l, async ({ page, request, isMobile }) => {
    test.setTimeout(110_000);
    if (isMobile) await page.setViewportSize({ width: 360, height: 760 });
    const manifest = await request.get(base + '/manifest.webmanifest');
    expect(await manifest.json()).toMatchObject({ lang: l, dir: dirOf(l), description: t.meta.description, id: '/' });
    const pages = new Map([
      ['', t.home.heroTitle], ['/cities', t.cities.title], ['/adventures', t.catalog.title],
      ['/dashboard', t.dashboard.title], ['/offline', t.offlinePage.title], ['/account', t.account.title],
      ['/adventures/marktbel', bell.title[l]], ['/play/marktbel', bell.title[l]], ['/no-such-page', t.notFound.title],
    ]);
    for (const c of cities) pages.set('/cities/' + c.slug, c.name[l]);
    for (const a of adventures) {
      pages.set('/adventures/' + a.slug, a.title[l]);
      pages.set('/adventures/' + a.slug + '/dossier', a.title[l]);
      pages.set('/play/' + a.slug, a.title[l]);
    }
    for (const [slug, doc] of Object.entries(t.legal.docs)) pages.set('/legal/' + slug, doc.title);
    for (const [query, title] of [
      ['', t.newsletter.invalidTitle], ['?done=confirmed', t.newsletter.confirmedTitle],
      ['?done=already', t.newsletter.confirmedTitle], ['?done=unsubscribed', t.newsletter.unsubscribedTitle],
      ['?confirm=00000000-0000-4000-8000-000000000000', t.newsletter.confirmCta],
      ['?unsubscribe=00000000-0000-4000-8000-000000000000', t.newsletter.unsubscribeCta],
    ] as const) pages.set('/newsletter' + query, title);
    for (const [path, title] of pages) await test.step(path || 'Home', async () => {
      await page.goto(base + path);
      await expect(page.locator('html')).toHaveAttribute('lang', l);
      await expect(page.locator('html')).toHaveAttribute('dir', dirOf(l));
      await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText(title);
      await expect(page.locator('a.skip-link')).toHaveText(t.nav.skip);
      await expect(page.locator('link[rel=manifest]')).toHaveAttribute('href', base + '/manifest.webmanifest');
      if (path.startsWith('/newsletter')) await expect(page).toHaveTitle(new RegExp(t.newsletter.title));
      await expect(page.locator('main')).not.toContainText(/\{[a-zA-Z]+\}/);
      await noHorizontalScroll(page);
    });
  });
  test('localized account validation, empty catalogue, offline and duo controls: ' + l, async ({ page }) => {
    await page.goto(base + '/account?error=callback');
    await expect(page.getByText(t.account.callbackError)).toBeVisible();
    await page.getByLabel(t.account.emailLabel).fill('invalid');
    await page.getByRole('button', { name: t.account.sendLink }).click();
    await expect(page.getByText(t.account.invalidEmail)).toBeVisible();
    await page.goto(base + '/adventures?q=__no_match_123');
    await expect(page.getByText(t.catalog.noResults)).toBeVisible();
    await page.goto(base + '/play/marktbel');
    await page.getByText(duo.title[l]).click();
    await expect(page.getByLabel(duo.code[l])).toBeVisible();
    await expect(page.getByRole('button', { name: duo.join[l] })).toBeVisible();
    await expect(page.getByRole('button', { name: t.game.offline.download })).toBeVisible();
    await noHorizontalScroll(page);
  });
}

test('the last-resort offline response uses the requested language even with an empty page cache', async ({ context, page }) => {
  await page.goto('/nl');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (const name of await caches.keys()) {
      if (name.startsWith('cq-pages-')) await caches.delete(name);
    }
  });
  await context.setOffline(true);
  for (const l of locales) {
    const response = await page.goto('/' + l + '/never-cached');
    expect(response?.status()).toBe(503);
    await expect(page.locator('html')).toHaveAttribute('lang', l);
    await expect(page.locator('html')).toHaveAttribute('dir', dirOf(l));
    await expect(page.locator('h1')).toHaveText(getDictionary(l).offlinePage.title);
  }
});
