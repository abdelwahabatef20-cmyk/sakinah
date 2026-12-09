/**
 * The admin screens that had no page or no real numbers: users, and the log.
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
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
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

for (const [path, name] of [
  ['/admin/users', 'admin-users-ar.png'],
  ['/admin/audit', 'admin-audit-ar.png'],
]) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await wait(1400);
  await shot(name);
  console.log(name, await page.evaluate(() => document.body.innerText.slice(0, 220).replace(/\n/g, ' | ')));
}

await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/admin/users`, { waitUntil: 'networkidle0' });
await wait(1200);
await shot('admin-users-en.png');

await browser.close();
