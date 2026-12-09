/**
 * The bulk licence clear, photographed against the real API and database.
 *
 * Selects three rows in the queue, enters one piece of evidence, confirms, and
 * photographs the selection bar, the confirm step, the report, and the report
 * when a second reviewer cleared one of the selected rows first. Arabic and
 * English. Run with the API on 4000 and the built app on 4173.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const API = process.env.API ?? 'http://127.0.0.1:4000';
const OUT = 'docs/screenshots';
const EMAIL = process.env.ADMIN_EMAIL ?? 'admin@sakinah.test';
const PASSWORD = process.env.ADMIN_PASSWORD ?? 'sakinah-admin-2026';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// Fixed-position bars are placed against the captured area, so capture the
// viewport itself; otherwise a bottom-anchored bar lands outside the image.
const shot = (path) => page.screenshot({ path, captureBeyondViewport: false });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
await mkdir(OUT, { recursive: true });

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
// The language lives in localStorage, so set it on a real page rather than on
// every new document, which would undo the switch to English later.
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));

const clickByText = async (text) => {
  const handle = await page.evaluateHandle((needle) => (
    [...document.querySelectorAll('button')].find((button) => button.textContent.includes(needle))
  ), text);
  const element = handle.asElement();
  if (!element) throw new Error(`no button containing "${text}"`);
  await element.click();
};

// --- sign in
await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', EMAIL);
await page.type('#password', PASSWORD);
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(800);
console.log('signed in:', await page.evaluate(() => document.body.textContent.includes('تسجيل الخروج')));

async function selectThree() {
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('ul li input[type="checkbox"]', { timeout: 15000 });
  const boxes = await page.$$('ul li input[type="checkbox"]');
  for (const box of boxes.slice(0, 3)) await box.click();
  await wait(300);
  return boxes.length;
}

// --- Arabic: selection bar, confirm step, report
console.log('checkbox rows available:', await selectThree());
await page.type('#bulk-evidence', 'SHOT-TEST-1');
await wait(200);
// scroll away from the top, to show the bar stays with the reviewer
await page.evaluate(() => window.scrollBy(0, 520));
await wait(300);
await shot(`${OUT}/admin-bulk-selected-ar.png`);
await page.evaluate(() => window.scrollTo(0, 0));
await wait(200);

await clickByText('اعتماد المحدد');
await wait(400);
await shot(`${OUT}/admin-bulk-confirm-ar.png`);

await clickByText('تأكيد الاعتماد');
await wait(1600);
const reportText = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
console.log('report shows a cleared count:', /اعتُمد\s+\d+/.test(reportText));
await shot(`${OUT}/admin-bulk-report-ar.png`);

// --- English: the same screens
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
console.log('checkbox rows available (en):', await selectThree());
await page.type('#bulk-evidence', 'SHOT-TEST-1');
await wait(200);
await shot(`${OUT}/admin-bulk-selected-en.png`);
await clickByText('Clear selected');
await wait(400);
await clickByText('Confirm clearing');
await wait(1600);
const enReport = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
console.log('en report shows a cleared count:', /cleared\./.test(enReport));
await shot(`${OUT}/admin-bulk-report-en.png`);

// --- the report when another reviewer got there first
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle0' });
await page.waitForSelector('ul li input[type="checkbox"]', { timeout: 15000 });
const queueIds = await page.evaluate(async (api) => {
  const response = await fetch(`${api}/admin/content-review`, { credentials: 'include' });
  const body = await response.json();
  return body.queue.map((row) => row.id);
}, API);
// clear the third row behind the screen's back, the way a second reviewer would
await page.evaluate(async (api, id) => {
  await fetch(`${api}/admin/licenses/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'cleared', permissionRef: 'SHOT-TEST-2' }),
  });
}, API, queueIds[2]);
const boxes2 = await page.$$('ul li input[type="checkbox"]');
for (const box of boxes2.slice(0, 3)) await box.click();
await page.type('#bulk-evidence', 'SHOT-TEST-1');
await clickByText('اعتماد المحدد');
await wait(300);
await clickByText('تأكيد الاعتماد');
await wait(1600);
const skipText = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
console.log('skip report shown:', skipText.includes('لم يتغيّر'));
await shot(`${OUT}/admin-bulk-skip-ar.png`);

await browser.close();
