import { expect, test } from '@playwright/test';
import { locales } from '../../src/i18n/config';
import { bell } from '../../src/content/marktbel';
import { noHorizontalScroll } from './helpers';

for (const locale of locales) {
  test(`home to free case to long Arnhem demo in ${locale}`, async ({ page, isMobile, context }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/' + locale);
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
    const hero = page.locator('.hm-he');
    const start = hero.getByRole('link', { name: bell.action[locale] });
    await expect(start).toBeInViewport();
    await expect(hero.getByText(bell.tag[locale])).toBeVisible();
    await expect(hero.locator('a[href="#verhalen"]')).toBeVisible();
    await noHorizontalScroll(page);
    await start.click();
    await expect(page).toHaveURL(new RegExp('/' + locale + '/play/marktbel$'));
    await page.getByRole('button', { name: bell.start[locale] }).click();
    for (const answer of ['KIST', '5235']) {
      const field = page.getByRole('textbox');
      await field.fill(answer);
      await field.press('Enter');
    }
    await page.getByRole('radio', { name: bell.choices[1]![locale] }).check();
    await context.setOffline(true);
    await page.getByRole('button', { name: bell.check[locale] }).click();
    const next = page.locator('a[href$="/adventures/het-duivelshuis"]');
    await expect(next).toHaveCount(0);
    await expect(page.getByText(bell.reconnect[locale], { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: bell.again[locale] })).toBeEnabled();
    await context.setOffline(false);
    await expect(next).toHaveAttribute('href', '/' + locale + '/adventures/het-duivelshuis');
    const title = await next.innerText();
    await noHorizontalScroll(page);
    await next.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('a[href$="/play/het-duivelshuis"]').first()).toBeVisible();
  });

  test(`catalogue filters and multilingual search in ${locale}`, async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
    const url = '/' + locale + '/adventures';
    await page.goto(url + '?city=arnhem');
    const entry = page.getByRole('heading', { level: 3, name: bell.title[locale] });
    await expect(entry).toHaveCount(1);
    await expect(page.locator('.av-story')).toHaveCount(2);
    await expect(page.locator('.av-story').first()).toContainText(bell.title[locale]);
    await noHorizontalScroll(page);
    await page.locator('#av-group').selectOption('duo');
    await expect(page).toHaveURL(/group=duo/);
    await expect(page.locator('.av-story')).toHaveCount(1);
    await expect(entry).toBeVisible();
    await page.goto(url + '?q=' + encodeURIComponent(bell.title[locale]) + '&theme=detective&difficulty=easy&duration=short&group=family');
    await expect(entry).toBeVisible();
    await page.goto(url + '?q=marktbel&city=heidelberg');
    await expect(page.locator('.av-empty')).toBeVisible();
    await expect(entry).toHaveCount(0);
    await page.goto(url + '?q=' + encodeURIComponent(bell.title.ar));
    await entry.getByRole('link').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(bell.title[locale]);
  });
}
