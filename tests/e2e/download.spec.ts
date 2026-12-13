import { expect, test } from '@playwright/test';
import { noHorizontalScroll } from './helpers';

const play = '/nl/play/het-duivelshuis';

test('Arnhem guest: data saver, interrupted download, retry, new tab without network and eviction', async ({ context, page }) => {
  test.setTimeout(120_000);
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
    localStorage.setItem('cityquest:3d', 'off');
  });
  await page.goto(play);
  await page.waitForFunction(async () => navigator.serviceWorker.controller && !!(await caches.match(location.pathname, { ignoreVary: true })));
  await expect(page.getByTestId('offline-ready')).toHaveCount(0);

  // Interrupt a real download, after the click but before the worker gets the game page.
  let interrupted = false;
  await context.route('**' + play, async (route) => {
    if (route.request().serviceWorker()) {
      interrupted = true;
      return route.abort('internetdisconnected');
    }
    await route.continue();
  });
  await page.getByRole('button', { name: 'Download dit avontuur' }).click();
  await expect(page.getByText(/Download niet voltooid/)).toBeVisible({ timeout: 30_000 });
  expect(interrupted).toBe(true);
  await expect(page.getByTestId('offline-ready')).toHaveCount(0);
  await context.unroute('**' + play);
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const meter = document.querySelector('progress');
      if (meter && meter.value > 0 && meter.value < meter.max) {
        sessionStorage.setItem('saw-progress', 'yes');
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, attributes: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Opnieuw proberen' }).click();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 45_000 });
  expect(await page.evaluate(() => sessionStorage.getItem('saw-progress'))).toBe('yes');
  await noHorizontalScroll(page);

  await page.close();
  await context.setOffline(true);
  const reopened = await context.newPage();
  await reopened.goto(play);
  await expect(reopened.getByTestId('offline-ready')).toBeVisible();
  await reopened.getByRole('button', { name: 'Start het avontuur' }).click();
  await expect(reopened.getByText('Gesimuleerd controlepunt', { exact: true })).toBeVisible();
  await reopened.close();

  const check = await context.newPage();
  await check.goto(play);
  await check.evaluate(async () => {
    const stored = JSON.parse(localStorage.getItem('cityquest:offline-ready:' + location.pathname)!);
    const [url, name] = stored.files.find(([path]: string[]) => path?.startsWith('/_next/static/'));
    await (await caches.open(name)).delete(url, { ignoreVary: true });
    window.dispatchEvent(new Event('offline'));
  });
  await expect(check.getByText(/Download niet voltooid/)).toBeVisible();
  await expect(check.getByTestId('offline-ready')).toHaveCount(0);
});

test('a missing file or private URL cannot be counted as a complete offline download', async ({ page }) => {
  await page.goto(play);
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 60_000 });
  const result = await page.evaluate(async () => {
    const worker = (await navigator.serviceWorker.ready).active!;
    const channel = new MessageChannel();
    return new Promise<{ ok: boolean; failed: number }>((resolve) => {
      channel.port1.onmessage = ({ data }) => resolve(data);
      worker.postMessage({
        type: 'warm', page: location.pathname,
        urls: ['/assets/does-not-exist-arnhem.glb', '/api/game/het-duivelshuis/pack'],
      }, [channel.port2]);
    });
  });
  expect(result.ok).toBe(false);
  expect(result.failed).toBe(1);
  expect(await page.evaluate(async () => !!(await caches.match('/api/game/het-duivelshuis/pack')))).toBe(false);
});

test('normal connection: a guest can start the download explicitly before automatic preparation', async ({ page }) => {
  await page.goto(play);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const download = page.getByRole('button', { name: 'Download dit avontuur' });
  await expect(download).toBeEnabled();
  await download.click();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole('button', { name: 'Download controleren' })).toBeEnabled();
});
