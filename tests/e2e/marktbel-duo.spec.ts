import { expect, test } from '@playwright/test';

test('two isolated guests: pair once, take turns, reconnect, finish together and close', async ({ browser, page, baseURL }) => {
  const second = await browser.newContext({ baseURL });
  try {
    const guest = await second.newPage();
    await page.goto('/nl');
    await page.locator('.hm-he a[href="/nl/play/marktbel"]').click();
    await guest.goto('/en');
    await guest.locator('.hm-he a[href="/en/play/marktbel"]').click();
    await page.getByText('Samen op twee toestellen').click();
    await page.getByRole('button', { name: 'Maak een duo' }).click();
    const code = await page.locator('code').innerText();
    expect(page.url()).not.toContain(code);
    await guest.getByText('Play on two devices').click();
    await guest.getByLabel('One-use code').fill(code);
    await guest.getByRole('button', { name: 'Join team' }).click();
    await expect(guest.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    await expect(guest.getByRole('heading', { name: 'Stall plan' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Kraamplan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bewijs' })).toHaveCount(0);
    await expect(guest.getByRole('textbox')).toHaveCount(0);
    await page.getByRole('textbox').fill('bad');
    await page.getByRole('button', { name: 'Controleer antwoord' }).click();
    await expect(page.getByText(/Nog niet/)).toBeVisible();
    await second.setOffline(true);
    await expect(guest.getByText(/Disconnected/)).toBeVisible();
    await page.getByRole('textbox').fill('KIST');
    await page.getByRole('textbox').press('Enter');
    await expect(page.getByText(/Het slot op de kist/)).toBeVisible();
    await second.setOffline(false);
    await expect(guest.getByText(/The chest lock/)).toBeVisible();
    await guest.reload();
    await guest.getByRole('textbox').fill('5235');
    await guest.getByRole('textbox').press('Enter');
    await page.getByRole('radio', { name: 'Brood' }).check();
    await page.getByRole('button', { name: 'Controleer antwoord' }).click();
    await expect(page.getByText('De bel klinkt weer!')).toBeVisible();
    await expect(guest.getByText('The bell rings again!')).toBeVisible();
    await page.getByRole('button', { name: 'Beëindig voor beiden' }).click();
    await expect(guest.getByText(/session ended/)).toBeVisible();
    await expect(guest.getByRole('button', { name: 'Start mini case' })).toBeVisible();
  } finally { await second.close(); }
});
