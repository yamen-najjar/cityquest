import { expect, test } from '@playwright/test';
import { locales } from '../../src/i18n/config';
import { bell, puzzles } from '../../src/content/marktbel';
import { noHorizontalScroll } from './helpers';

for (const locale of locales) {
  test(`free Market Bell from the catalogue or Arnhem page: ${locale}`, async ({ page, context }) => {
    await page.goto(`/${locale}/${locale === 'nl' ? 'cities/arnhem' : 'adventures'}`);
    await page.getByRole('link', { name: bell.title[locale] }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(bell.title[locale]);
    if (locale === 'nl') {
      await page.getByRole('button', { name: 'Download dit avontuur' }).click();
      await expect(page.getByText(/Klaar voor offline spelen/)).toBeVisible({ timeout: 45000 });
      await context.setOffline(true);
      await page.reload();
    }
    await page.getByRole('button', { name: bell.start[locale] }).click();
    const check = page.getByRole('button', { name: bell.check[locale] });
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await page.getByRole('textbox').fill('bad');
    await check.click();
    await expect(page.getByText(bell.wrong[locale])).toBeVisible();
    await page.getByRole('textbox').fill('K-I-S-T');
    await page.getByRole('textbox').press('Enter');
    await expect(page.getByText(puzzles[1]!.question[locale])).toBeVisible();
    await page.reload();
    await page.getByRole('textbox').fill(locale === 'ar' ? '٥٢٣٥' : '5235');
    await check.click();
    await page.getByRole('radio', { name: bell.choices[1]![locale] }).check();
    await check.click();
    await expect(page.getByText(bell.end[locale])).toBeFocused();
    await noHorizontalScroll(page);
    await page.getByRole('button', { name: bell.again[locale] }).click();
    await expect(page.getByText(puzzles[0]!.question[locale])).toBeVisible();
  });
}
