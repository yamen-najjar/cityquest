import { expect, test, type Page } from '@playwright/test';
import { openSave } from './helpers';

const PLAY = '/en/play/het-duivelshuis';
const OWN_FILES = ['figures.glb', 'brick.jpg', 'brick-normal.jpg', 'sandstone.jpg', 'sandstone-normal.jpg', 'slate.jpg', 'slate-normal.jpg'].map((f) => `/assets/duivelshuis/${f}`);

/** A run that has just come to a chapter; 1 is the three devils, 7 the accusation. */
function save(chapter: 1 | 7, extra: Record<string, unknown> = {}) {
  const now = Date.now();
  const solved = ['message', 'duivels', 'sabelspoort', 'carillon', 'sonsbeek', 'rijnkade', 'archief'].slice(0, chapter);
  return {
    version: 2, adventure: 'het-duivelshuis', mode: 'classic', chapter, stage: 'travel', solved,
    inventory: chapter === 7 ? ['whole-ledger', 'iron-key'] : ['ledger-half'],
    hintsUsed: {}, wrongAttempts: {}, asked: {}, notes: '', deductions: [], choices: {}, caught: 0, relief: 0, seized: null,
    recovering: false, phoneRead: [], replies: {}, leadsSolved: [], secrets: [], decision: null,
    team: { name: 'Owls', players: 2 }, startedAt: now - 60_000, finishedAt: null, elapsedMs: 60_000, lastActiveAt: now,
    ...extra,
  };
}

/** The scene has been built and drawn: it can be skipped, and then played again. */
async function plays(page: Page) {
  await page.getByRole('button', { name: /Skip/ }).click({ timeout: 45_000 });
  await expect(page.getByRole('button', { name: /Watch again/ })).toBeVisible();
}

for (const [chapter, title] of [[1, 'The Three Devils'], [7, 'The Accusation']] as const) {
  test(`the Devil’s House in 3D: both scenes of “${title}” play`, async ({ page }) => {
    test.setTimeout(150_000);
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('response', (r) => { if (r.url().includes('/assets/') && !r.ok()) problems.push(`${r.status()} ${r.url()}`); });
    await openSave(page, PLAY, save(chapter), 'on');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await plays(page);

    const solved = save(chapter).solved.concat(chapter === 1 ? 'duivels' : 'aanklacht');
    await openSave(page, PLAY, save(chapter, { stage: 'solved', solved }), 'on');
    await plays(page);
    expect(problems).toEqual([]);
  });
}

test('the Devil’s House in 3D comes along in the download and plays without a network', async ({ context, page }) => {
  test.setTimeout(150_000);
  // A saved run, but not opened yet: the download is offered on the start screen.
  await page.goto('/icon.svg');
  await page.evaluate((run) => {
    localStorage.setItem('cityquest:3d', 'on');
    localStorage.setItem('cityquest:progress:het-duivelshuis', JSON.stringify(run));
  }, save(1));
  await page.goto(PLAY);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.getByRole('button', { name: 'Download this adventure' }).click();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 90_000 });
  const missing = await page.evaluate(async (files) => {
    const found = await Promise.all(files.map((f) => caches.match(f, { ignoreVary: true })));
    return files.filter((_, i) => !found[i]);
  }, OWN_FILES);
  expect(missing).toEqual([]);

  await page.close();
  await context.setOffline(true);
  const reopened = await context.newPage();
  await reopened.goto(PLAY);
  await reopened.getByRole('button', { name: /^Continue/ }).click();
  await expect(reopened.getByRole('heading', { level: 1 })).toHaveText('The Three Devils');
  await plays(reopened);
});
