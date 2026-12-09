/**
 * Admin review screens against the real API and database.
 *
 * Signs in as the admin account through the UI, clears the licence of the verse
 * the seed deliberately left unverified, publishes it, and photographs each
 * step. Run with the API on 4000 and the app preview on 4173.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const EMAIL = process.env.ADMIN_EMAIL ?? 'admin@sakinah.test';
const PASSWORD = process.env.ADMIN_PASSWORD ?? 'sakinah-admin-2026';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
await mkdir(OUT, { recursive: true });

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => localStorage.setItem('sakinah:lang', 'ar'));

const log = (...args) => console.log(...args);

// --- sign in through the real form
await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', EMAIL);
await page.type('#password', PASSWORD);
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await new Promise((resolve) => setTimeout(resolve, 800));
const signedIn = await page.evaluate(() => document.body.textContent.includes('تسجيل الخروج'));
log('signed in:', signedIn);

// --- the review queue
await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle0' });
await page.waitForSelector('ul li', { timeout: 15000 });
const queueSize = await page.$$eval('ul li', (items) => items.length);
const firstType = await page.$eval('ul li', (item) => item.textContent.slice(0, 40));
log('queue rows rendered:', queueSize);
log('first row starts:', firstType);
await page.screenshot({ path: `${OUT}/admin-queue-ar.png` });

// --- clear the first licence with evidence
const refInput = await page.$('ul li input[id^="ref-"]');
if (!refInput) throw new Error('no permission-reference field on the first queue row');
await refInput.type('Tanzil terms, permission ref TZL-2026-001');
const clearButton = await page.evaluateHandle(() => {
  const row = document.querySelector('ul li');
  return [...row.querySelectorAll('button')].find((button) => button.textContent.includes('اعتماد الترخيص'));
});
await clearButton.asElement().click();
await new Promise((resolve) => setTimeout(resolve, 1200));
const clearedText = await page.evaluate(() => {
  const row = document.querySelector('ul li');
  return row ? row.textContent.slice(0, 200) : 'row gone';
});
log('after clearing:', clearedText.includes('تم اعتماد الترخيص') ? 'cleared notice shown' : clearedText);
await page.screenshot({ path: `${OUT}/admin-cleared-ar.png` });

// --- publish it
const publishButton = await page.evaluateHandle(() => {
  const row = document.querySelector('ul li');
  return [...row.querySelectorAll('button')].find((button) => button.textContent.includes('انشر'));
});
if (publishButton.asElement()) {
  await publishButton.asElement().click();
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const published = await page.evaluate(() => document.querySelector('ul li').textContent.includes('تم النشر'));
  log('published notice:', published);
  await page.screenshot({ path: `${OUT}/admin-published-ar.png` });
} else {
  log('no publish button on the row');
}

// --- licences and the log
await page.goto(`${BASE}/admin/licences`, { waitUntil: 'networkidle0' });
await new Promise((resolve) => setTimeout(resolve, 600));
await page.screenshot({ path: `${OUT}/admin-licences-ar.png` });

await page.goto(`${BASE}/admin/audit`, { waitUntil: 'networkidle0' });
await new Promise((resolve) => setTimeout(resolve, 900));
const auditRows = await page.$$eval('tbody tr', (rows) => rows.map((row) => row.textContent.replace(/\s+/g, ' ').slice(0, 90)));
log('audit rows:', auditRows.length);
for (const row of auditRows.slice(0, 4)) log('  -', row);
await page.screenshot({ path: `${OUT}/admin-audit-ar.png` });

// --- English
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle0' });
await page.waitForSelector('ul li', { timeout: 15000 });
await page.screenshot({ path: `${OUT}/admin-queue-en.png` });

await browser.close();
