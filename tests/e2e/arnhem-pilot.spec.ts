import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { hetDuivelshuis as story } from '../../src/content/adventures/het-duivelshuis';
import { newProgress } from '../../src/lib/engine/progress';
import { noHorizontalScroll } from './helpers';

type CardWindow = Window & { showCard?: (url: string) => Promise<void>; stopped?: () => boolean };
const play = '/nl/play/het-duivelshuis';
const cards = story.chapters.map((_, i) =>
  'data:image/svg+xml;base64,' + readFileSync(`docs/arnhem/stop-${i + 1}.svg`).toString('base64'),
);

// Only the camera is synthetic. The real scanner reads video frames with jsQR, using the same artwork
// as the paper cards. No permissions, physical camera or participant data are needed.
async function useCards(page: Page) {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 330;
    const ctx = canvas.getContext('2d')!;
    const win = window as CardWindow;
    win.showCard = async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const stream = canvas.captureStream(10);
        // A canvas only emits changed frames. Redraw it like a camera held over a stationary card.
        const timer = window.setInterval(() => {
          if (stream.active) ctx.drawImage(canvas, 0, 0);
          else window.clearInterval(timer);
        }, 80);
        win.stopped = () => stream.getTracks().every((tr) => tr.readyState === 'ended');
        return stream;
      },
    });
  });
}

async function stop(page: Page, index: number) {
  const save = newProgress(story.slug, { name: 'Proef', players: 2 }, Date.now());
  save.chapter = index;
  save.solved = story.chapters.slice(0, index).map((chapter) => chapter.id);
  await page.evaluate((p) => {
    localStorage.setItem('cityquest:3d', 'off');
    localStorage.setItem('cityquest:progress:' + p.adventure, JSON.stringify(p));
    sessionStorage.setItem('cityquest:playing', p.adventure);
  }, save);
  await page.reload();
  await expect(page.locator('section[aria-labelledby="cp-title"] [data-route-status="digital"]')).toHaveText('Digitale demo');
  await expect(page.getByText('Gesimuleerd controlepunt', { exact: true })).toBeVisible();
  await expect(page.getByText(/Blijf buiten op openbaar terrein/)).toBeVisible();
}

test('Arnhem: no unverified meeting coordinates or invented route length', async ({ page }) => {
  await page.goto('/nl/adventures/het-duivelshuis');
  await expect(page.getByText('Afstand nog niet gemeten').first()).toBeVisible();
  await expect(page.getByText(/8 gesimuleerde controlepunten/)).toBeVisible();
  await expect(page.getByText(/51\.9842|ca\. 5 km/)).toHaveCount(0);
  await noHorizontalScroll(page);
});

test('Arnhem: all eight demo pins are reachable with simulated GPS, never needed in person', async ({ page, context }) => {
  test.setTimeout(150_000);
  await context.grantPermissions(['geolocation']);
  await page.goto(play);
  // Let the start screen finish restoring storage before setting the first simulated stop.
  await expect(page.getByRole('button', { name: 'Start het avontuur' })).toBeVisible();
  for (const [i, chapter] of story.chapters.entries()) {
    await test.step(chapter.checkpoint.id, async () => {
      const { lat, lng } = chapter.checkpoint.coordinates!;
      await context.setGeolocation({ latitude: lat, longitude: lng, accuracy: 5 });
      await stop(page, i);
      await page.getByRole('button', { name: 'Ik ben er', exact: true }).click();
      const proceed = page.getByRole('button', { name: 'Verder naar de puzzel' });
      await expect(proceed).toBeFocused();
      await proceed.press('Enter');
      await expect(page.locator('#puzzle-title')).toBeVisible();
    });
  }
});

test('Arnhem: every printed card is accepted at its own stop, offline too', async ({ page, context }) => {
  test.setTimeout(180_000);
  await useCards(page);
  await page.goto(play);
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 90_000 });
  await context.setOffline(true);
  for (const [i, card] of cards.entries()) {
    await test.step('QR ' + (i + 1), async () => {
      await stop(page, i);
      const show = (url: string) => page.evaluate((data) =>
        (window as CardWindow).showCard!(data), url);
      await show(cards[(i + 1) % cards.length]!);
      await page.getByRole('button', { name: 'QR-code scannen' }).click();
      await expect(page.getByText(/Scan de QR-code op de testkaart/)).toBeVisible();
      await page.waitForFunction(() => (document.querySelector('video')?.currentTime ?? 0) > 0.3, null, { timeout: 8000 });
      await expect(page.getByRole('button', { name: 'Verder naar de puzzel' })).toHaveCount(0);
      await show(card);
      await expect(page.getByRole('button', { name: 'Verder naar de puzzel' })).toBeFocused();
      expect(await page.evaluate(() => (window as CardWindow).stopped!())).toBe(true);
    });
  }
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByText('Terug bij de gevel van het Duivelshuis', { exact: true }).first()).toBeVisible();
});

test('Arnhem: a distant pin is not a walking instruction; blocked camera still allows manual play', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 52.1, longitude: 5.2, accuracy: 10 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => { throw new DOMException('Denied', 'NotAllowedError'); },
    });
  });
  await page.goto(play);
  await page.getByRole('button', { name: 'Start het avontuur' }).click();
  await page.getByRole('button', { name: 'Ik ben er', exact: true }).click();
  await expect(page.getByText(/Loop er niet naartoe/)).toBeVisible();
  await page.getByRole('button', { name: 'QR-code scannen' }).click();
  await expect(page.getByText(/Cameratoegang staat uit/)).toBeVisible();
  await page.getByRole('button', { name: 'Annuleren' }).click();
  await expect(page.getByRole('button', { name: 'QR-code scannen' })).toBeFocused();
  await page.getByRole('button', { name: 'Handmatig bevestigen' }).click();
  await expect(page.locator('#puzzle-title')).toBeVisible();
});
