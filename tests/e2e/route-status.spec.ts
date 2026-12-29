import { expect, test, type Locator, type Page } from '@playwright/test';
import { locales, type Locale } from '../../src/i18n/config';
import { noHorizontalScroll } from './helpers';

const digital = { nl: 'Digitale demo', de: 'Digitale Demo', en: 'Digital demo', ar: 'نسخة تجريبية رقمية' };
const home = { nl: 'Thuiszaak', de: 'Fall für zu Hause', en: 'Play at home', ar: 'قضية منزلية' };

async function check(page: Page, scope: Locator, locale: Locale, status: 'home' | 'digital') {
  const label = scope.locator('[data-route-status="' + status + '"]');
  await expect(label).toBeVisible();
  await expect(label).toHaveText((status === 'home' ? home : digital)[locale]);
  await expect(label.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-route-status="tested"]')).toHaveCount(0);
  await noHorizontalScroll(page);
}

for (const locale of locales) {
  test('route status: discovery, case file, play and home-only case in ' + locale, async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 760 });
    const base = '/' + locale;
    await page.goto(base);
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
    await check(page, page.locator('.hm-dateline'), locale, 'home');
    await expect(page.locator('.hm-index [data-route-status="digital"]')).toHaveCount(3);
    await page.locator('.hm-index a[href="#het-duivelshuis"]').click();
    const card = page.locator('#het-duivelshuis');
    await check(page, card, locale, 'digital');
    await card.getByRole('heading', { level: 3 }).getByRole('link').click();
    await check(page, page.locator('.ad-case-hero'), locale, 'digital');
    const note = page.locator('.ad-case-hero').getByRole('note');
    await expect(note).toContainText({ nl: 'niet ter plekke getest', en: 'not been tested on site', de: 'nicht vor Ort getestet', ar: 'لم يُختبر مسار المشي' }[locale]);
    const actions = page.locator('.ad-case-hero__actions');
    await expect(actions).toBeVisible();
    // Translated warnings and wrapped buttons must not spill over the next section.
    expect(await page.locator('.ad-case-hero__meta').evaluate(el =>
      el.getBoundingClientRect().bottom - el.parentElement!.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
    expect(await note.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
      await actions.evaluate(el => el.getBoundingClientRect().top));
    await actions.locator('a[href$="/play/het-duivelshuis"]').click();
    await expect(page).toHaveURL(new RegExp(base + '/play/het-duivelshuis$'));
    await check(page, page.locator('#main'), locale, 'digital');
    await page.goto(base + '/adventures/het-duivelshuis/dossier');
    await check(page, page.locator('#dossier'), locale, 'digital');
    await page.goto(base + '/adventures?city=arnhem');
    await check(page, page.locator('.av-story').first(), locale, 'home');
    await check(page, page.locator('.av-story').last(), locale, 'digital');
    await page.locator('#t-marktbel a').click();
    await expect(page).toHaveURL(new RegExp(base + '/play/marktbel$'));
    await check(page, page.locator('#main'), locale, 'home');
    await expect(page.locator('[data-route-status="digital"]')).toHaveCount(0);
    await page.locator('a[href$="/cities"]').click();
    await check(page, page.locator('.ct-lines a[href$="/play/marktbel"]'), locale, 'home');
    await expect(page.locator('.ct-lines [data-route-status="digital"]')).toHaveCount(3);
    await page.locator('h2 a[href$="/cities/arnhem"]').click();
    await check(page, page.locator('aside'), locale, 'home');
    await check(page, page.locator('.cy-story'), locale, 'digital');
  });
}
