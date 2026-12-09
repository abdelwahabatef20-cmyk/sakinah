/**
 * A short console sweep: the main routes, signed out and signed in as an admin.
 *
 * It prints each visit as it happens, so a browser crash still leaves the
 * results of everything visited before it.
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const ADMIN = { email: 'admin@sakinah.test', password: 'sakinah-admin-2026' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ROUTES = ['/', '/quran', '/quran/2', '/listen', '/hadith', '/tafsir', '/tafsir/ar-tafsir-al-mukhtasar', '/azkar', '/azkar/morning-and-evening-remembrances', '/gallery', '/favourites', '/competitions', '/account', '/search', '/search?q=%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9'];
const ADMIN_ROUTES = ['/notifications', '/admin', '/admin/authoring', '/admin/users', '/admin/audit', '/admin/licences', '/admin/competitions'];
const RAW_KEY = /\b[A-Z][A-Z0-9]*(?:\.[A-Z0-9_]+)+\b/;

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
let errors = [];
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text().slice(0, 160)); });
page.on('pageerror', (error) => errors.push('pageerror: ' + String(error).slice(0, 160)));

async function visit(route, lang) {
  errors = [];
  try {
    await page.evaluate((next) => localStorage.setItem('sakinah:lang', next), lang);
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
    await wait(700);
    const text = await page.evaluate(() => document.body.innerText);
    const issues = [];
    if (text.trim().length < 40) issues.push('empty render');
    const raw = text.match(RAW_KEY);
    if (raw) issues.push('raw key ' + raw[0]);
    if (/\b(undefined|NaN)\b/.test(text)) issues.push('literal undefined or NaN');
    issues.push(...errors);
    console.log(issues.length ? 'PROBLEM' : 'ok     ', lang, route, issues.join(' | '));
  } catch (problem) {
    console.log('FAILED ', lang, route, String(problem).slice(0, 140));
  }
}

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
for (const route of ROUTES) await visit(route, 'ar');
await page.goto(`${BASE}/signin`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#email', { timeout: 8000 });
await page.type('#email', ADMIN.email);
await page.type('#password', ADMIN.password);
await Promise.all([
  page.waitForNavigation({ waitUntil: 'domcontentloaded' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(800);
for (const route of [...ROUTES, ...ADMIN_ROUTES]) await visit(route, 'ar');
for (const route of ['/', '/quran', '/admin/users']) await visit(route, 'en');
await browser.close();
console.log('sweep done');
