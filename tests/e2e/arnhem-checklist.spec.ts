import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { getAdventure } from '../../src/content/adventures';
import { routeVersion } from '../../src/content/route-version.server';
import { noHorizontalScroll } from './helpers';

const file = resolve('.cityquest-local/CityQuest-Arnhem-checklist.html');
const story = getAdventure('het-duivelshuis')!;
const version = routeVersion(story)!;

test.beforeAll(() => {
  execFileSync('npm', ['run', 'checklist:arnhem']);
});

test('field file: all eight stops, four languages, offline reopen, report and version isolation', async ({ context, page, isMobile }, info) => {
  const html = readFileSync(file, 'utf8');
  for (const { checkpoint: cp } of story.chapters) {
    expect(html.includes(cp.code!)).toBe(false);
    expect(html.includes(String(cp.coordinates!.lat))).toBe(false);
  }
  const path = info.outputPath('checklist.html');
  writeFileSync(path, html);
  const url = pathToFileURL(path).href;
  const requests: string[] = [];
  context.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await context.setOffline(true);
  if (isMobile) await page.setViewportSize({ width: 320, height: 690 });
  await page.goto(url);
  await expect(page.locator('#version')).toHaveText(version);
  await expect(page.locator('#stops section')).toHaveCount(8);
  await expect(page.locator('#stops select')).toHaveCount(24);
  for (const locale of ['de','en','ar','nl'] as const) {
    await page.locator('#lang').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
    await expect(page.locator('#stop-7')).toContainText(story.chapters[7]!.checkpoint.name[locale]);
    await noHorizontalScroll(page);
  }
  await page.locator('#gps-0').selectOption('pass');
  await page.locator('#qr-3').selectOption('problem');
  await page.locator('#access-7').selectOption('pass');
  await page.locator('#notes-3').fill('<b>Test</b> · مسار');
  await expect(page.locator('#save')).toContainText('Lokaal opgeslagen');
  await page.reload();
  await expect(page.locator('#summary')).toContainText('3/24');
  await page.close();
  const next = await context.newPage();
  await next.goto(url);
  await expect(next.locator('#qr-3')).toHaveValue('problem');
  await expect(next.locator('#notes-3')).toHaveValue('<b>Test</b> · مسار');
  const download = next.waitForEvent('download');
  await next.locator('.download').last().click();
  const report = readFileSync(await (await download).path(), 'utf8');
  for (const item of [version, 'GPS: Geslaagd', 'QR: Probleem', 'Toegankelijkheid: Geslaagd', 'Niet getest', '<b>Test</b> · مسار']) {
    expect(report).toContain(item);
  }
  for (const { checkpoint: cp } of story.chapters) {
    expect(report).toContain(cp.id);
    expect(report.includes(cp.code!)).toBe(false);
  }
  writeFileSync(path, html.replace(version, 'route-v1:' + '0'.repeat(64)));
  await next.reload();
  await expect(next.locator('#summary')).toContainText('0/24');
  await expect(next.locator('#notes-3')).toHaveValue('');
  await next.locator('#gps-1').selectOption('problem');
  next.once('dialog', d => d.accept());
  await next.locator('#reset').click();
  await expect(next.locator('#summary')).toContainText('0/24');
  writeFileSync(path, html);
  await next.reload();
  await expect(next.locator('#summary')).toContainText('3/24');
  expect(requests).toEqual([]);
});

test('field file: blocked storage gives an explicit warning and still allows export', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Denied', 'SecurityError'); },
  }));
  await page.goto(pathToFileURL(file).href);
  await page.locator('#notes-0').fill('Testopmerking');
  await expect(page.locator('#save')).toContainText('Niet opgeslagen');
  const download = page.waitForEvent('download');
  await page.locator('.download').first().click();
  expect(readFileSync(await (await download).path(), 'utf8')).toContain('Testopmerking');
});
