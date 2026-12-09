/**
 * The counted nouns, on the screens that show them.
 *
 * Arabic changes the noun with the number, so the same helper has to be seen at
 * work in a few places: the surah count, a surah's verses, the hadith counts,
 * the gallery, the licence list, and a competition with one entrant.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@sakinah.test', password: process.env.ADMIN_PASSWORD ?? 'sakinah-admin-2026' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
await mkdir(OUT, { recursive: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
const shot = (name) => page.screenshot({ path: `${OUT}/${name}`, captureBeyondViewport: false });

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));

for (const [path, name] of [
  ['/quran', 'counts-quran-ar.png'],
  ['/listen', 'counts-listen-ar.png'],
  ['/quran/2', 'counts-surah-ar.png'],
  ['/hadith', 'counts-hadith-ar.png'],
  ['/gallery', 'counts-gallery-ar.png'],
]) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await wait(900);
  await shot(name);
  console.log(name, await page.evaluate(() => document.body.innerText.slice(0, 160).replace(/\n/g, ' | ')));
}

await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', ADMIN.email);
await page.type('#password', ADMIN.password);
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(700);
await page.goto(`${BASE}/admin/licences`, { waitUntil: 'networkidle0' });
await wait(900);
await shot('counts-licences-ar.png');
console.log('licences', await page.evaluate(() => document.body.innerText.slice(0, 200).replace(/\n/g, ' | ')));

await browser.close();
