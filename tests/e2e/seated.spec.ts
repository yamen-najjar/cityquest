import { expect, test } from '@playwright/test';
import { noHorizontalScroll } from './helpers';

test('seated Arnhem: offline restart, no sensors and a reversible switch without losing the puzzle', async ({ context, page }) => {
  await page.addInitScript(() => {
    const unexpected = () => {
      sessionStorage.setItem('requested-sensor', 'yes');
      throw new Error('unexpected sensor access');
    };
    Object.defineProperty(navigator.geolocation, 'getCurrentPosition', { value: unexpected });
    Object.defineProperty(navigator.geolocation, 'watchPosition', { value: unexpected });
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: unexpected });
  });
  const switchMode = page.getByRole('checkbox', { name: 'Spelen zonder trappen of camera' });
  await page.goto('/nl/play/het-duivelshuis');
  await switchMode.check();
  await page.getByRole('button', { name: 'Download dit avontuur' }).click();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 45000 });
  await page.getByRole('button', { name: 'Start het avontuur' }).click();
  const open = page.getByRole('button', { name: 'Open de puzzel zonder te reizen' });
  await expect(open).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(switchMode).toBeChecked();
  await expect(page.getByText('Digitaal controlepunt')).toBeVisible();
  await expect(page.getByRole('button', { name: 'QR-code scannen' })).toHaveCount(0);
  await expect(page.locator('.leaflet-container, video')).toHaveCount(0);
  await noHorizontalScroll(page);
  await switchMode.uncheck();
  await expect(page.getByRole('button', { name: 'QR-code scannen' })).toBeVisible();
  await switchMode.check();
  await open.press('Enter');
  await expect(page.locator('#puzzle-title')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('requested-sensor'))).toBeNull();
});
