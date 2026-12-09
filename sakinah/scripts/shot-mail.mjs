/**
 * The account emails, walked through the real UI against the echo transport.
 *
 * Registers a new account, lands on the verify screen, asks for the code again,
 * then uses the code from the notice to finish, and photographs each step in
 * Arabic plus the verify screen in English. Run with the API on 4000 and the
 * built app on 4173, with no MAIL_API_KEY set.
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
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
const shot = (path) => page.screenshot({ path, captureBeyondViewport: false });

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));

const email = `mail-${Date.now()}@example.com`;

// --- register
await page.goto(`${BASE}/register`, { waitUntil: 'networkidle0' });
await page.type('#fullName', 'Mail Reader');
await page.type('#email', email);
await page.type('#password', 'Sakinah-pass-2026');
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(900);
console.log('landed on:', page.url());
await shot(`${OUT}/auth-verify-resend-ar.png`);

// --- ask for the code again
const resendButton = await page.evaluateHandle(() => (
  [...document.querySelectorAll('button')].find((button) => button.textContent.includes('أرسل الرمز مرة أخرى'))
));
if (!resendButton.asElement()) throw new Error('no resend button on the verify screen');
await resendButton.asElement().click();
await wait(900);
const resentText = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
console.log('resend notice shown:', resentText.includes('أرسلنا رمزًا جديدًا'));
await shot(`${OUT}/auth-verify-resent-ar.png`);

// --- use the newest code the server gave the page
const code = await page.evaluate(() => {
  const matches = document.body.textContent.match(/\b\d{6}\b/g) ?? [];
  return matches[matches.length - 1] ?? '';
});
console.log('code used:', code);
await page.type('#code', code);
await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  page.click('button[type="submit"]'),
]);
await wait(700);
console.log('after verifying:', page.url());
await shot(`${OUT}/auth-verified-ar.png`);

// --- English
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/verify?email=${encodeURIComponent(email)}`, { waitUntil: 'networkidle0' });
await wait(500);
await shot(`${OUT}/auth-verify-resend-en.png`);

await browser.close();
