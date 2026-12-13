import { expect, test, type Page } from '@playwright/test';

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test('the home page loads in all four languages, Arabic right to left', async ({ page }) => {
  for (const [path, lang, dir, title] of [
    ['/de', 'de', 'ltr', 'Wer nahm die Marktglocke mit?'],
    ['/en', 'en', 'ltr', 'Who took the market bell?'],
    ['/nl', 'nl', 'ltr', 'Wie nam de marktbel mee?'],
    ['/ar', 'ar', 'rtl', 'من أخذ جرس السوق؟'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('html')).toHaveAttribute('dir', dir);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await noHorizontalScroll(page);
  }
});

test('a bare URL redirects to a language', async ({ page }) => {
  await page.goto('/adventures');
  await expect(page).toHaveURL(/\/(de|en|ar)\/adventures$/);
});

test('navigation, search and filters work', async ({ page, isMobile }) => {
  await page.goto('/en');
  await page.getByRole('searchbox', { name: 'Search adventures' }).fill('Heidelberg');
  await page.getByRole('button', { name: 'Search' }).first().click();
  await expect(page).toHaveURL(/\/en\/adventures\?q=Heidelberg/);
  await expect(page.getByRole('status').filter({ hasText: 'adventure' })).toHaveText('2 adventures');

  await page.getByLabel('Theme').selectOption('treasure');
  await expect(page.getByText('No adventure matches these filters yet.')).toBeVisible();
  await page.getByRole('link', { name: 'Reset filters' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'adventure' })).toHaveText('4 adventures');

  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).last().getByRole('link', { name: 'Cities' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cities');
  await page.getByRole('link', { name: 'View Heidelberg' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Heidelberg');

  await page.getByRole('link', { name: 'The Lost Manuscript' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Lost Manuscript');
  await expect(page.locator('.ad-price').getByText('€24.90')).toBeVisible();
  await expect(page.locator('.ad-price')).toContainText('incl. 19 % VAT (€3.98)');
  await noHorizontalScroll(page);
});

test('the adventures list: filters narrow it, grouped per city, and an empty result says so', async ({ page }) => {
  await page.goto('/en/adventures');
  await expect(page.getByRole('status').filter({ hasText: 'adventure' })).toHaveText('4 adventures');
  await expect(page.getByRole('heading', { level: 2, name: 'Heidelberg' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Arnhem' })).toBeVisible();

  // A city filter keeps only that city's band
  await page.locator('#av-city').selectOption('arnhem');
  await expect(page).toHaveURL(/city=arnhem/);
  await expect(page.getByRole('status').filter({ hasText: 'adventure' })).toHaveText('2 adventures');
  await expect(page.getByRole('heading', { level: 3, name: 'The Missing Market Bell' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'The Devil’s House Secret' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Heidelberg' })).toHaveCount(0);

  // Search narrows further; nothing matching shows the empty line with a way back
  await page.goto('/en/adventures?q=zzzz');
  await expect(page.getByText('No adventure matches these filters yet.')).toBeVisible();
  await page.getByRole('link', { name: 'Reset filters' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'adventure' })).toHaveText('4 adventures');
});

test('switching language keeps the page and its filters', async ({ page, isMobile }) => {
  await page.goto('/en/adventures?theme=mystery');
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/de\/adventures\?theme=mystery$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abenteuer');
});

test('the newsletter form validates and reports a real status', async ({ page }) => {
  await page.goto('/en');
  const email = page.getByRole('textbox', { name: 'Email address' });
  await email.fill('not-an-email');
  await page.getByRole('button', { name: 'Notify me' }).click();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
  // A valid address reports the truth: double opt-in ("check your inbox") when a backend is configured,
  // or "not available" when it isn't (e.g. CI). It never fakes a subscription.
  await email.fill('player@example.com');
  await page.getByRole('button', { name: 'Notify me' }).click();
  await expect(page.getByText(/check your inbox|not available right now/i)).toBeVisible({ timeout: 15_000 });
});

test('unknown pages show the localised 404', async ({ page }) => {
  const res = await page.goto('/de/gibt-es-nicht');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hier verliert sich die Spur');
});
