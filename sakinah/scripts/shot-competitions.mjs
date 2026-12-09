/**
 * Competitions, walked end to end through the real UI and database.
 *
 * An admin creates a competition, announces it and starts it; a reader joins,
 * sends an entry; the admin approves it, closes the competition and calculates
 * the ranking; the reader sees the leaderboard. Arabic throughout, with the
 * competition page also captured in English.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@sakinah.test', password: process.env.ADMIN_PASSWORD ?? 'sakinah-admin-2026' };
const PLAYER = { email: process.env.PLAYER_EMAIL, password: process.env.PLAYER_PASSWORD ?? 'Sakinah-pass-2026' };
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

const clickText = async (text, root = null) => {
  const handle = await page.evaluateHandle((needle, scope) => {
    const node = scope ? document.querySelector(scope) : document;
    return [...node.querySelectorAll('button, a')].find((item) => item.textContent.trim().includes(needle));
  }, text, root);
  const element = handle.asElement();
  if (!element) {
    await page.screenshot({ path: '/tmp/debug-click.png' });
    const dump = await page.evaluate(() => ({
      url: location.pathname,
      buttons: [...document.querySelectorAll('button, a')].map((item) => item.textContent.trim()).filter(Boolean),
      text: document.body.innerText.slice(0, 900),
    }));
    console.log('CLICK FAILED for', text, JSON.stringify(dump, null, 2));
    throw new Error(`nothing clickable containing "${text}"`);
  }
  await element.click();
  await wait(900);
};

const setValue = async (selector, value) => page.evaluate((sel, next) => {
  const element = document.querySelector(sel);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(element, next);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}, selector, value);

async function signIn({ email, password }) {
  await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
  await page.type('#email', email);
  await page.type('#password', password);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
    page.click('button[type="submit"]'),
  ]);
  await wait(700);
}

async function signOut() {
  const signedOut = await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent.includes('تسجيل الخروج'));
    if (!button) return false;
    button.click();
    return true;
  });
  if (!signedOut) throw new Error('no sign-out button');
  await wait(900);
}

// --- the admin creates, announces and starts a competition
await signIn(ADMIN);
await page.goto(`${BASE}/admin/competitions`, { waitUntil: 'networkidle0' });
await wait(500);

const stamp = Date.now().toString().slice(-6);
await page.type('#comp-title-ar', 'مسابقة ختم جزء عمّ');
await page.type('#comp-title-en', 'Juz Amma completion');
await setValue('#comp-slug', `juz-amma-${stamp}`);
await page.type('#comp-rules-ar', 'اقرأ الجزء كاملًا وسجّل عدد الصفحات التي قرأتها.');
await page.type('#comp-rules-en', 'Read the whole juz and log the pages you read.');
await setValue('#comp-starts', '2026-12-09');
await setValue('#comp-ends', '2026-12-20');
await clickText('أنشئ المسابقة');
await wait(1200);
console.log('created:', await page.evaluate(() => document.body.textContent.includes('أُنشئت المسابقة')));
await shot('admin-competition-created-ar.png');

await clickText('أعلنها');
await wait(700);
await clickText('ابدأها');
await wait(900);
console.log('running:', await page.evaluate(() => document.body.textContent.includes('جارية')));

// --- the reader joins and sends an entry
await signOut();
await signIn(PLAYER);
await page.goto(`${BASE}/competitions`, { waitUntil: 'networkidle0' });
await wait(700);
await shot('competitions-list-ar.png');

await clickText('افتح المسابقة');
await wait(1200);
await shot('competition-detail-ar.png');

await clickText('سجّل في المسابقة');
await wait(1200);
await page.type('#amount', '20');
await page.type('#note', 'قرأت الجزء كاملًا، عشرون صفحة.');
await clickText('أرسل العمل');
await wait(1400);
const submitted = await page.evaluate(() => document.body.textContent.includes('أُرسل عملك للمراجعة'));
console.log('submitted:', submitted);
await shot('competition-submitted-ar.png');

// --- the admin approves it, closes the competition and calculates the ranking
await signOut();
await signIn(ADMIN);
await page.goto(`${BASE}/admin/competitions`, { waitUntil: 'networkidle0' });
await wait(600);
await clickText('راجع الأعمال');
await wait(1200);
await shot('admin-competition-entries-ar.png');

await page.type('input[id^="reason-"]', 'المراجعة طابقت الملاحظة مع المقطع المسجل.');
await clickText('اعتمد');
await wait(1400);
const approved = await page.evaluate(() => document.body.textContent.includes('معتمد'));
console.log('approved:', approved);

await page.goto(`${BASE}/admin/competitions`, { waitUntil: 'networkidle0' });
await wait(600);
await clickText('أغلقها');
await wait(800);
await clickText('احسب الترتيب');
await wait(1400);
const finalised = await page.evaluate(() => document.body.textContent.includes('حُسب الترتيب'));
console.log('finalised:', finalised);

// --- the reader sees the ranking
await signOut();
await signIn(PLAYER);
await page.goto(`${BASE}/competitions`, { waitUntil: 'networkidle0' });
await wait(600);
await clickText('افتح المسابقة');
await wait(1400);
const ranked = await page.evaluate(() => document.body.textContent.includes('الترتيب'));
console.log('leaderboard shown:', ranked);
await shot('competition-leaderboard-ar.png');

// --- and the same page in English
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.reload({ waitUntil: 'networkidle0' });
await wait(900);
await shot('competition-leaderboard-en.png');

await browser.close();
