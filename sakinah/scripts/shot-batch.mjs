/**
 * Account settings, the Arabic licence name, and the page controls.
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
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
const shot = (name) => page.screenshot({ path: `${OUT}/${name}`, captureBeyondViewport: false });

const signIn = async (email, password) => {
  await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
  await page.type('#email', email);
  await page.type('#password', password);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
    page.click('button[type="submit"]'),
  ]);
  await wait(700);
};

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));

// A reader's own account.
await signIn('player-1796777384@example.com', 'Sakinah-pass-2026');
await page.goto(`${BASE}/account`, { waitUntil: 'networkidle0' });
await wait(900);
await shot('account-ar.png');
console.log('account ar:', await page.evaluate(() => document.body.innerText.slice(0, 240).replace(/\n/g, ' | ')));

await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/account`, { waitUntil: 'networkidle0' });
await wait(900);
await shot('account-en.png');

// The admin tables: the Arabic licence name and the page controls.
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await signIn('admin@sakinah.test', 'sakinah-admin-2026');
await page.goto(`${BASE}/admin/audit`, { waitUntil: 'networkidle0' });
await wait(1400);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await wait(400);
await shot('admin-audit-pager-ar.png');

await page.goto(`${BASE}/admin/licences`, { waitUntil: 'networkidle0' });
await wait(1600);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await wait(500);
await shot('licences-rows-pager-ar.png');
console.log('licences rows:', await page.evaluate(() => document.body.innerText.slice(-320).replace(/\n/g, ' | ')));

await browser.close();
