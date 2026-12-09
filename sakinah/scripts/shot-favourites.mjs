/**
 * Real browser screenshots of the favourites flow.
 *
 * Run against a served build: `npm run preview -- --port 4173` then
 * `node scripts/shot-favourites.mjs`. It saves the favourites it clicks, so a
 * fresh profile is used and storage is cleared first.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });

const log = (...args) => console.log(...args);

async function clearStorage() {
  await page.goto(`${BASE}/quran/1`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
}

/** Clicks the favourite button on a verse and reports what it was labelled. */
async function favouriteVerse(surah, ayah, labelPart) {
  await page.goto(`${BASE}/quran/${surah}`, { waitUntil: 'networkidle0' });
  await page.waitForSelector(`article[data-ayah="${ayah}"]`);
  const label = await page.evaluate(
    (ayahNumber, part) => {
      const article = document.querySelector(`article[data-ayah="${ayahNumber}"]`);
      const button = [...article.querySelectorAll('button')].find((item) =>
        (item.getAttribute('aria-label') ?? '').includes(part),
      );
      if (!button) return null;
      button.click();
      return button.getAttribute('aria-label');
    },
    ayah,
    labelPart,
  );
  if (!label) throw new Error(`No favourite button on ${surah}:${ayah}`);
  await new Promise((resolve) => setTimeout(resolve, 250));
  return label;
}

await mkdir(OUT, { recursive: true });
await clearStorage();

log('favourited 1:2 ->', await favouriteVerse(1, 2, 'المفضلة'));
log('favourited 112:1 ->', await favouriteVerse(112, 1, 'المفضلة'));
log('favourited 2:255 ->', await favouriteVerse(2, 255, 'المفضلة'));

// The favourites page.
await page.goto(`${BASE}/favourites`, { waitUntil: 'networkidle0' });
await page.waitForSelector('[data-favourites-status]');
const status = await page.$eval('[data-favourites-status]', (el) => el.textContent.trim());
const cards = await page.$$eval('[data-favourites-list] li', (items) => items.length);
log('status line:', status);
log('saved rows rendered:', cards);
await page.screenshot({ path: `${OUT}/favourites-page-ar.png`, fullPage: true });

// English, to show both languages.
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/favourites`, { waitUntil: 'networkidle0' });
await page.waitForSelector('[data-favourites-status]');
const statusEn = await page.$eval('[data-favourites-status]', (el) => el.textContent.trim());
log('status line (en):', statusEn);
await page.screenshot({ path: `${OUT}/favourites-page-en.png`, fullPage: true });

// Phone width, Arabic.
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await page.goto(`${BASE}/favourites`, { waitUntil: 'networkidle0' });
await page.waitForSelector('[data-favourites-status]');
await page.screenshot({ path: `${OUT}/favourites-page-phone-ar.png`, fullPage: true });

// Removing one must take it off the list.
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
await page.goto(`${BASE}/favourites`, { waitUntil: 'networkidle0' });
await page.waitForSelector('[data-favourites-list] li');
const before = await page.$$eval('[data-favourites-list] li', (items) => items.length);
await page.click('[data-favourites-list] li button');
await new Promise((resolve) => setTimeout(resolve, 400));
const after = await page.$$eval('[data-favourites-list] li', (items) => items.length);
log(`remove: ${before} rows -> ${after} rows`);

// Reload: favourites must survive, because they are stored, not held in state.
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForSelector('[data-favourites-list] li');
const persisted = await page.$$eval('[data-favourites-list] li', (items) => items.length);
log('after reload:', persisted, 'rows');

await browser.close();
