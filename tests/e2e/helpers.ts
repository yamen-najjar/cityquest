import { expect, type Page } from '@playwright/test';

export async function fresh(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
}

/**
 * Opens a game in the middle of a saved run. The save is written from a plain file of this site, where no
 * game script runs. Written from the game page itself, a slow machine could still be starting the start
 * screen, which then clears the "playing" mark again: the test got "Continue" instead of the open game.
 */
export async function openSave(page: Page, path: string, save: { adventure: string }, view3d: 'on' | 'off' | null = 'off') {
  await page.goto('/icon.svg');
  await page.evaluate(({ save, view3d }) => {
    localStorage.clear();
    sessionStorage.clear();
    if (view3d) localStorage.setItem('cityquest:3d', view3d);
    localStorage.setItem('cityquest:progress:' + save.adventure, JSON.stringify(save));
    sessionStorage.setItem('cityquest:playing', save.adventure);
  }, { save, view3d });
  await page.goto(path);
}

// Located checkpoints (Phase 4) show "Confirm manually" as the always-available fallback; a checkpoint
// with no coordinates still shows "I am at the checkpoint". Match either by default.
export async function arrive(page: Page, label: string | RegExp = /Confirm manually|I am at the checkpoint/) {
  await page.getByRole('button', { name: label }).click();
}

export async function answer(page: Page, text: string) {
  await page.getByRole('textbox', { name: /answer|Antwort|إجابتك/ }).fill(text);
  await page.getByRole('button', { name: 'Check answer' }).click();
}

export async function correct(page: Page) {
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible({ timeout: 10_000 });
}

export async function next(page: Page) {
  await page.getByRole('button', { name: /Next chapter|To the finale/ }).click();
}

/** Sets a number lock: the 3D dials when shown (spin buttons), otherwise the typed field. */
export async function setCode(page: Page, code: string) {
  const dial = page.getByRole('spinbutton', { name: 'Dial 1' });
  // The 3D lock loads in its own chunk: wait for it or for the typed field, whichever the page shows.
  await expect(dial.or(page.getByRole('textbox', { name: /answer|Antwort|إجابتك/ })).first()).toBeVisible({ timeout: 15_000 });
  if (await dial.count()) {
    for (let i = 0; i < code.length; i++) await page.getByRole('spinbutton', { name: `Dial ${i + 1}` }).press(code[i]!);
    await page.getByRole('button', { name: 'Check answer' }).click();
  } else {
    await answer(page, code);
  }
}

export async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

/** Answers case-report questions: pairs of [question text, option label], then files the report. */
export async function fileReport(page: Page, picks: [RegExp | string, string][]) {
  for (const [question, option] of picks) {
    await page.getByRole('group', { name: question }).getByRole('button', { name: option, exact: true }).click();
  }
  await page.getByRole('button', { name: 'File the report' }).click();
}
