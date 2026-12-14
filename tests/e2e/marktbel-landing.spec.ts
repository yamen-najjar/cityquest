import { expect, test } from '@playwright/test';
import { bell, puzzles } from '../../src/content/marktbel';
import { bellLanding as copy, bellLandingPath } from '../../src/content/marktbel-landing';
import { dirOf, locales } from '../../src/i18n/config';
import { getDictionary } from '../../src/i18n/dictionary';
import { ogLocale, siteUrl } from '../../src/lib/site';
import { noHorizontalScroll } from './helpers';

const paths = locales.map(l => '/' + l + '/adventures/marktbel');
const alternates = [...locales, 'x-default'].map(lang =>
  [lang, siteUrl + '/' + (lang === 'x-default' ? 'de' : lang) + '/adventures/marktbel'],
).sort();

test('sitemap lists each introduction once; the only play exceptions expose the noindex directive', async ({ request, page }) => {
  const robots = (await (await request.get('/robots.txt')).text()).split(/\r?\n/);
  expect(robots).toContain('Sitemap: ' + siteUrl + '/sitemap.xml');
  expect(robots).toContain('Disallow: /*/play/');
  expect(robots.filter(x => x.startsWith('Allow: ')).sort()).toEqual(
    ['Allow: /', ...locales.map(l => 'Allow: /' + l + '/play/marktbel$')].sort(),
  );
  const xml = await (await request.get('/sitemap.xml')).text();
  const entries = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    return Array.from(doc.getElementsByTagNameNS('*', 'url'), entry => ({
      url: entry.getElementsByTagNameNS('*', 'loc')[0]!.textContent!,
      translations: Array.from(entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'),
        link => [link.getAttribute('hreflang'), link.getAttribute('href')]).sort(),
    }));
  }, xml);
  expect(xml).not.toContain('/play/');
  const introductions = entries.filter(e => e.url.includes('/marktbel'));
  expect(introductions.map(e => e.url).sort()).toEqual(paths.map(p => siteUrl + p).sort());
  for (const entry of introductions) expect(entry.translations).toEqual(alternates);
});

test.describe('server HTML without hydration', () => {
  test.use({ javaScriptEnabled: false });
  for (const locale of locales) {
    test('indexable, spoiler-free introduction and separate noindex game: ' + locale, async ({ page, request }) => {
      const path = '/' + locale + bellLandingPath;
      const game = '/' + locale + '/play/marktbel';
      for (const url of [path, game]) {
        const redirect = await request.get(url + '/', { maxRedirects: 0 });
        expect(redirect.status()).toBe(308);
        expect(new URL(redirect.headers().location!, redirect.url()).pathname).toBe(url);
      }
      const response = await page.goto(path + '?utm_source=test');
      expect(response?.status()).toBe(200);
      expect(response?.headers()['x-robots-tag'] || '').not.toContain('noindex');
      const html = await response!.text();
      for (const spoiler of [bell.reveal[locale], ...puzzles.flatMap(p => [p.hint[locale], p.question[locale], p.evidence[locale]])]) {
        expect(html.includes(spoiler), 'No puzzle clues or solution in public HTML').toBe(false);
      }
      const title = bell.title[locale] + ': ' + copy.genre[locale];
      await expect(page).toHaveTitle(title + ' · CityQuest');
      await expect(page.locator('head meta[name=description]')).toHaveAttribute('content', copy.description[locale]);
      await expect(page.locator('meta[name=robots][content*="noindex"]')).toHaveCount(0);
      await expect(page.locator('head link[rel=canonical]')).toHaveAttribute('href', siteUrl + path);
      const languages = await page.locator('head link[rel=alternate][hreflang]').evaluateAll(links =>
        links.map(a => [a.getAttribute('hreflang'), a.getAttribute('href')]).sort());
      expect(languages).toEqual(alternates);
      for (const [key, value] of Object.entries({ title, description: copy.description[locale], locale: ogLocale[locale], url: siteUrl + path })) {
        await expect(page.locator('head meta[property="og:' + key + '"]')).toHaveAttribute('content', value);
      }
      const image = new URL((await page.locator('head meta[property="og:image"]').getAttribute('content'))!);
      expect(image.origin).toBe(siteUrl);
      expect((await request.get(image.pathname + image.search)).headers()['content-type']).toContain('image/png');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(bell.title[locale]);
      await expect(page.locator('.mb-case__how')).toContainText(getDictionary(locale).game.offline.download);
      await expect(page.getByRole('link', { name: copy.play[locale] })).toHaveAttribute('href', game);

      await page.goto(game);
      await expect(page.locator('head meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
      await expect(page.locator('link[rel=canonical], link[hreflang], meta[property^="og:"]')).toHaveCount(0);
    });
  }
});

for (const locale of locales) {
  test('home, catalogue and Arnhem link to the introduction; free play opens puzzle one: ' + locale, async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
    const base = '/' + locale;
    for (const from of ['/adventures', '/cities/arnhem', '']) {
      await page.goto(base + from);
      const link = page.getByRole('link', { name: copy.about[locale] });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', base + bellLandingPath);
    }
    await page.getByRole('link', { name: copy.about[locale] }).click();
    await expect(page).toHaveURL(base + bellLandingPath);
    await expect(page.locator('html')).toHaveAttribute('dir', dirOf(locale));
    await expect(page.locator('.mb-case__links a')).toHaveCount(2);
    for (const path of ['/cities/arnhem', '/adventures']) {
      await expect(page.locator('.mb-case__links a[href="' + base + path + '"]')).toBeVisible();
    }
    await noHorizontalScroll(page);
    const play = page.getByRole('link', { name: copy.play[locale] });
    await expect(play).toBeInViewport();
    await play.click();
    await expect(page).toHaveURL(base + '/play/marktbel');
    await page.getByRole('button', { name: bell.start[locale] }).click();
    await expect(page.getByText(puzzles[0]!.question[locale])).toBeVisible();
  });
}
