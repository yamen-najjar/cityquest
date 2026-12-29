import { expect, test } from '@playwright/test';
import { locales } from '../../src/i18n/config';
import { bell, puzzles } from '../../src/content/marktbel';
import { noHorizontalScroll } from './helpers';

const labels = { nl: 'Speel verder', en: 'Continue playing', ar: 'تابع اللعب', de: 'Weiterspielen' };

for (const locale of locales) test('home resumes a local mini case in ' + locale, async ({ context, page, isMobile }) => {
  await page.goto('/nl');
  await expect(page.locator('.hm-resume')).toHaveCount(0);
  await page.locator('.hm-he a[href="/nl/play/marktbel"]').click();
  await page.getByRole('button', { name: bell.start.nl }).click();
  await page.getByRole('textbox').fill('KIST');
  await page.getByRole('textbox').press('Enter');
  await expect(page.getByText(puzzles[1]!.question.nl)).toBeVisible();
  await page.close();
  const home = await context.newPage();
  if (isMobile) await home.setViewportSize({ width: 320, height: 680 });
  await home.goto('/' + locale);
  const resume = home.locator('.hm-he').getByRole('link', { name: labels[locale] + ' ' + bell.title[locale] });
  await expect(resume).toHaveAttribute('href', '/' + locale + '/play/marktbel#solo');
  await expect(resume.locator('[data-route-status="home"]')).toBeVisible();
  await expect(home.locator('.hm-he').getByRole('link', { name: bell.action[locale] })).toBeVisible();
  await noHorizontalScroll(home);
  await resume.press('Enter');
  await expect(home.getByText(puzzles[1]!.question[locale])).toBeVisible();
  await home.getByRole('textbox').fill('5235');
  await home.getByRole('textbox').press('Enter');
  await home.getByRole('radio').nth(1).check();
  await home.getByRole('button', { name: bell.check[locale] }).click();
  await expect(home.getByText(bell.end[locale])).toBeVisible();
  await home.goto('/' + locale);
  await expect(home.locator('.hm-resume')).toHaveCount(0);
});

test('latest playable save wins across games and opens a full case directly from a fresh tab', async ({ context, page }) => {
  await page.goto('/nl/play/marktbel');
  await page.getByRole('button', { name: bell.start.nl }).click();
  await expect(page.getByText(puzzles[0]!.question.nl)).toBeVisible();
  await page.goto('/en/play/het-duivelshuis');
  await page.getByRole('textbox', { name: 'Team name (optional)' }).fill('Secret Owls');
  await page.getByRole('button', { name: 'Start the adventure' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Anonymous Message');
  await page.close();
  const home = await context.newPage();
  await home.goto('/en');
  const link = home.locator('.hm-resume');
  await expect(link).toHaveText(/The Devil’s House Secret/);
  await expect(link.locator('[data-route-status="digital"]')).toBeVisible();
  await expect(home.getByText(/Secret Owls/)).toHaveCount(0);
  await link.click();
  await expect(home.getByRole('heading', { level: 1 })).toHaveText('The Anonymous Message');
  await home.goto('/en');
  await expect(link).toHaveAttribute('href', '/en/play/het-duivelshuis#resume');
  const other = await context.newPage();
  await other.goto('/en/play/marktbel');
  await other.getByRole('textbox').fill('KIST');
  await other.getByRole('textbox').press('Enter');
  await expect(link).toHaveAttribute('href', '/en/play/marktbel#solo');
  await other.evaluate(() => localStorage.setItem('cityquest:mini:bell-1', '{'));
  await expect(link).toHaveAttribute('href', '/en/play/het-duivelshuis#resume');
  await other.evaluate(() => localStorage.removeItem('cityquest:progress:het-duivelshuis'));
  await expect(link).toHaveCount(0);
});

test('solo shortcut preserves an unrelated duo membership and does not display its code', async ({ page }) => {
  await page.goto('/nl/play/marktbel');
  await page.getByRole('button', { name: bell.start.nl }).click();
  await page.getByText('Samen op twee toestellen').click();
  await page.getByRole('button', { name: 'Maak een duo' }).click();
  const code = await page.locator('code').innerText();
  await page.goto('/nl');
  await page.locator('.hm-resume').click();
  await expect(page.getByText(puzzles[0]!.question.nl)).toBeVisible();
  await expect(page.locator('code')).toHaveCount(0);
  await page.getByRole('button', { name: 'Terug naar duo' }).click();
  expect(await page.locator('code').innerText() === code).toBe(true);
  await page.getByRole('button', { name: 'Beëindig voor beiden' }).click();
});

test('offline shortcut depends on the selected language and retained download, not only progress', async ({ context, page }) => {
  await page.goto('/nl/play/marktbel');
  await page.getByRole('button', { name: bell.start.nl }).click();
  await page.getByRole('button', { name: 'Download dit avontuur' }).click();
  await expect(page.getByText(/Klaar voor offline spelen/)).toBeVisible({ timeout: 45_000 });
  await page.goto('/nl');
  const wrongLanguage = await context.newPage();
  await wrongLanguage.goto('/en');
  await expect(wrongLanguage.locator('.hm-resume')).toBeVisible();
  await context.setOffline(true);
  await expect(wrongLanguage.locator('.hm-resume')).toHaveCount(0);
  await page.bringToFront();
  await page.locator('.hm-resume').click();
  await expect(page.getByText(puzzles[0]!.question.nl)).toBeVisible();
  await context.setOffline(false);
  await page.goto('/nl');
  await expect(page.locator('.hm-resume')).toBeVisible();
  await page.evaluate(async () => {
    const path = '/nl/play/marktbel';
    const { files } = JSON.parse(localStorage.getItem('cityquest:offline-ready:' + path)!);
    const [url, cacheName] = files.find(([key]: string[]) => key?.endsWith('.js'));
    await (await caches.open(cacheName)).delete(url, { ignoreVary: true });
  });
  await context.setOffline(true);
  await expect(page.locator('.hm-resume')).toHaveCount(0);
  await context.setOffline(false);
  await expect(page.locator('.hm-resume')).toBeVisible();
});

test('offline full-case shortcut needs both the installed game and its answer pack', async ({ context, page }) => {
  await page.goto('/nl/play/het-duivelshuis');
  await page.getByRole('button', { name: 'Download dit avontuur' }).click();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: 'Start het avontuur' }).click();
  await expect(page.getByText('Gesimuleerd controlepunt', { exact: true })).toBeVisible();
  await page.close();
  const home = await context.newPage();
  await home.goto('/nl');
  await expect(home.locator('.hm-resume')).toBeVisible();
  await context.setOffline(true);
  await home.locator('.hm-resume').click();
  await expect(home.getByText('Gesimuleerd controlepunt', { exact: true })).toBeVisible();
  await context.setOffline(false);
  await home.goto('/nl');
  await expect(home.locator('.hm-resume')).toBeVisible();
  await home.evaluate(() => localStorage.removeItem('cityquest:pack:het-duivelshuis'));
  await context.setOffline(true);
  await expect(home.locator('.hm-resume')).toHaveCount(0);
});

test('blocked storage keeps a new game accessible without a resume claim', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('storage blocked', 'SecurityError'); },
  }));
  await page.goto('/nl');
  await page.locator('.hm-he a[href="/nl/play/marktbel"]').click();
  await page.getByRole('button', { name: bell.start.nl }).click();
  await expect(page.getByText(puzzles[0]!.question.nl)).toBeVisible();
  await expect(page.getByText(bell.storage.nl)).toBeVisible();
  await page.goto('/nl');
  await expect(page.locator('.hm-he a[href="/nl/play/marktbel"]')).toBeVisible();
  await expect(page.locator('.hm-resume')).toHaveCount(0);
});
