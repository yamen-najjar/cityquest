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

const marker = 'cityquest:marktbel:duo:v2';
test('a new tab recovers the same role after a failed read, never a closed room', async ({ browser, page, baseURL }) => {
  const second = await browser.newContext({ baseURL });
  try {
    const guest = await second.newPage();
    await page.goto('/nl');
    await page.locator('.hm-he a[href="/nl/play/marktbel"]').click();
    await page.getByText('Samen op twee toestellen').click();
    await page.getByRole('button', { name: 'Maak een duo' }).click();
    const code = await page.locator('code').innerText();
    await guest.goto('/en/play/marktbel');
    await guest.getByText('Play on two devices').click();
    await guest.getByLabel('One-use code').fill(code);
    await guest.getByRole('button', { name: 'Join team' }).click();
    await expect(guest.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    const credentials = (await second.cookies()).filter(c => c.name.startsWith('cq-duo-'));
    expect(credentials.length).toBe(1);
    expect(credentials[0]!.httpOnly).toBe(true);
    const persisted = await guest.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie, location.href]));
    expect(persisted.includes(credentials[0]!.value) || persisted.includes(code)).toBe(false);
    await guest.close();
    await page.getByRole('textbox').fill('KIST');
    await page.getByRole('textbox').press('Enter');
    await expect(page.getByText(/Het slot op de kist/)).toBeVisible();

    const reopened = await second.newPage();
    await reopened.route('**/api/marktbel', route => route.fulfill({ status: 503, json: null }));
    await reopened.goto('/en');
    await reopened.locator('.hm-he a[href="/en/play/marktbel"]').click();
    await expect(reopened.getByText(/Disconnected/)).toBeVisible();
    await expect(reopened.getByRole('heading', { name: 'Evidence' })).toHaveCount(0);
    await expect(reopened.getByRole('textbox')).toHaveCount(0);
    await reopened.unroute('**/api/marktbel');
    await expect(reopened.getByText(/The chest lock/)).toBeVisible();
    await expect(reopened.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    await expect(reopened.getByRole('heading', { name: 'Stall plan' })).toHaveCount(0);
    await reopened.getByRole('textbox').fill('5235');
    await reopened.getByRole('textbox').press('Enter');
    await expect(page.getByRole('radio', { name: 'Brood' })).toBeVisible();
    await reopened.close();
    await page.getByRole('button', { name: 'Beëindig voor beiden' }).click();
    await expect(page.getByRole('button', { name: 'Start de mini-zaak' })).toBeVisible();
    const late = await second.newPage();
    await late.goto('/en/play/marktbel');
    await expect(late.getByText(/session ended/)).toBeVisible();
    expect(await late.evaluate(key => localStorage.getItem(key), marker)).toBeNull();
    expect((await second.cookies()).some(c => c.name.startsWith('cq-duo-'))).toBe(false);
  } finally { await second.close(); }
});

test('expired or damaged selectors are discarded without disclosing or recreating a role', async ({ page }) => {
  await page.goto('/nl/play/marktbel');
  await page.getByText('Samen op twee toestellen').click();
  await page.getByRole('button', { name: 'Maak een duo' }).click();
  await expect(page.locator('code')).toBeVisible();
  await page.evaluate(key => {
    const m = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...m, expires: Date.now() - 1 }));
  }, marker);
  const requests: string[] = [];
  page.on('request', req => { if (req.url().endsWith('/api/marktbel')) requests.push(req.method()); });
  for (const raw of [null, '{']) {
    if (raw) await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [marker, raw]);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Start de mini-zaak' })).toBeVisible();
    expect(await page.evaluate(key => localStorage.getItem(key), marker)).toBeNull();
  }
  expect(requests).toEqual([]);
});

test('forgetting here does not end the other player’s room or erase solo progress', async ({ browser, page, baseURL }) => {
  const other = await browser.newContext({ baseURL });
  try {
    await page.goto('/nl/play/marktbel');
    await page.getByText('Samen op twee toestellen').click();
    await page.getByRole('button', { name: 'Maak een duo' }).click();
    const code = await page.locator('code').innerText();
    const guest = await other.newPage();
    await guest.goto('/en/play/marktbel');
    await guest.getByRole('button', { name: 'Start mini case' }).click();
    await guest.getByRole('textbox').fill('KIST');
    await guest.getByRole('textbox').press('Enter');
    await expect(guest.getByText(/The chest lock/)).toBeVisible();
    await guest.getByText('Play on two devices').click();
    await guest.getByLabel('One-use code').fill(code);
    await guest.getByRole('button', { name: 'Join team' }).click();
    await expect(guest.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    await guest.locator('summary').filter({ hasText: 'Forget team' }).click();
    await guest.getByRole('button', { name: /Forget team/ }).click();
    await expect(guest.getByText(/The chest lock/)).toBeVisible();
    await expect.poll(async () => (await other.cookies()).some(c => c.name.startsWith('cq-duo-'))).toBe(false);
    await guest.reload();
    await expect(guest.getByText(/The chest lock/)).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Kraamplan' })).toBeVisible();
    await page.getByRole('button', { name: 'Beëindig voor beiden' }).click();
  } finally { await other.close(); }
});
