/**
 * The licence review screen: sources first, rows second.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
await mkdir(OUT, { recursive: true });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 300)));
await page.setViewport({ width: 1440, height: 1200, deviceScaleFactor: 2 });
const shot = (name) => page.screenshot({ path: `${OUT}/${name}`, captureBeyondViewport: false });

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', 'admin@sakinah.test');
await page.type('#password', 'sakinah-admin-2026');
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(800);

await page.goto(`${BASE}/admin/licences`, { waitUntil: 'networkidle0' });
await wait(1600);
await shot('licences-sources-ar.png');
console.log('sources ar:', await page.evaluate(() => document.body.innerText.slice(0, 400).replace(/\n/g, ' | ')));

// Open the confirm panel on the largest source: this is the click that would
// clear thousands of rows, so the shot has to show what it says first.
const opened = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')];
  const target = buttons.find((button) => button.textContent.includes('اعتمد المصدر كله'));
  if (!target) return false;
  target.click();
  return true;
});
await wait(600);
await shot('licences-confirm-ar.png');
console.log('confirm panel opened:', opened);

await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/admin/licences`, { waitUntil: 'networkidle0' });
await wait(1600);
await shot('licences-sources-en.png');

await browser.close();
