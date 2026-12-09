/** The hadith section as a reader sees it before anything is published, and the empty search state. */
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 160)));
await page.setViewport({ width: 1440, height: 950, deviceScaleFactor: 2 });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));

async function shot(path, file) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await wait(1400);
  await page.screenshot({ path: `${OUT}/${file}` });
  console.log(`${file}:`, (await page.evaluate(() => document.body.innerText)).slice(0, 260).replace(/\n/g, ' | '));
}

await shot('/hadith/abudawud', 'hadith-unpublished-ar.png');
await shot('/search?q=hello', 'search-none-ar.png');
await browser.close();
