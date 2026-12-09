/** The search screen in both languages, plus the authoring list in Arabic. */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const Q = encodeURIComponent('الصلاة');
const NONE = encodeURIComponent('الحج');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir(OUT, { recursive: true });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 160)); });
await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 2 });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });

async function shot(lang, path, file, full = false) {
  await page.evaluate((next) => localStorage.setItem('sakinah:lang', next), lang);
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await wait(1200);
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: full });
  const text = await page.evaluate(() => document.body.innerText);
  console.log(`${file}:`, text.slice(0, 300).replace(/\n/g, ' | '));
}

await shot('ar', `/search?q=${Q}`, 'search-ar.png', true);
await shot('en', `/search?q=${Q}`, 'search-en.png', true);
await shot('ar', `/search?q=${NONE}`, 'search-none-ar.png');

// The authoring list in Arabic, for the chapter-name fix.
await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', 'admin@sakinah.test');
await page.type('#password', 'sakinah-admin-2026');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.click('button[type="submit"]')]);
await wait(900);
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await page.goto(`${BASE}/admin/authoring`, { waitUntil: 'networkidle0' });
await wait(1600);
await page.screenshot({ path: `${OUT}/authoring-ar-chapters.png` });
console.log('authoring-ar:', (await page.evaluate(() => document.body.innerText)).slice(0, 400).replace(/\n/g, ' | '));
await browser.close();
