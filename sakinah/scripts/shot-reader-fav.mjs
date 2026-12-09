/**
 * The reader with a saved verse, at phone width, where the verse actions are
 * always visible (they are hover-revealed on desktop, which a screenshot
 * cannot show honestly).
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

await page.goto(`${BASE}/quran/1`, { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForSelector('article[data-ayah="2"]');

const label = await page.evaluate(() => {
  const article = document.querySelector('article[data-ayah="2"]');
  const button = [...article.querySelectorAll('button')].find((item) =>
    (item.getAttribute('aria-label') ?? '').includes('المفضلة'),
  );
  button.click();
  return button.getAttribute('aria-label');
});
await new Promise((resolve) => setTimeout(resolve, 300));

const active = await page.$eval('article[data-ayah="2"] button[aria-pressed="true"]', (el) => el.getAttribute('aria-label'));
console.log('clicked:', label);
console.log('pressed button now reads:', active);

await page.evaluate(() => document.querySelector('article[data-ayah="2"]').scrollIntoView({ block: 'center' }));
await new Promise((resolve) => setTimeout(resolve, 400));
await page.screenshot({ path: `${OUT}/favourites-reader-phone-ar.png` });
await (await page.$('article[data-ayah="2"]')).screenshot({ path: `${OUT}/favourites-verse-saved-ar.png` });

await browser.close();
