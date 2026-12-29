import { expect, test, type Locator, type Page } from '@playwright/test';
import { locales } from '../../src/i18n/config';
import { bell } from '../../src/content/marktbel';
import { noHorizontalScroll } from './helpers';

// Don't focus controls programmatically: a missing tab stop should fail this test.
async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let tab = 0; tab < 40; tab++) {
    if (await control.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(control).toBeFocused();
}

for (const locale of locales) {
  test('keyboard only: home, finish and replay in ' + locale, async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 680 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/' + locale);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await tabTo(page, page.locator('.hm-he').getByRole('link', { name: bell.action[locale] }));
    await page.keyboard.press('Enter');
    await tabTo(page, page.getByRole('button', { name: bell.start[locale] }));
    await page.keyboard.press('Enter');
    const heading = page.getByRole('heading', { level: 2 });
    for (const answer of ['KIST', '5235']) {
      await expect(heading).toBeFocused();
      await noHorizontalScroll(page);
      await tabTo(page, page.getByRole('textbox'));
      await page.keyboard.type(answer);
      await page.keyboard.press('Enter');
    }
    await expect(heading).toBeFocused();
    await tabTo(page, page.getByRole('radio').first());
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio').nth(1)).toBeChecked();
    await tabTo(page, page.getByRole('button', { name: bell.check[locale] }));
    await page.keyboard.press('Enter');
    await expect(page.getByText(bell.end[locale])).toBeFocused();
    await noHorizontalScroll(page);
    await tabTo(page, page.getByRole('button', { name: bell.again[locale] }));
    await page.keyboard.press('Enter');
    await expect(heading).toContainText('1 / 3');
    await expect(heading).toBeFocused();
    await expect(page.getByRole('textbox')).toHaveValue('');
  });
}
