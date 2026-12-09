/**
 * Screenshots of the account screens.
 *
 * MODE=static  the normal build: no server, so the pages say so.
 * MODE=api     built with VITE_API_URL pointing at a port with nothing on it,
 *              so submitting a real form produces a real failure message.
 */
import { mkdir } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const MODE = process.env.MODE ?? 'static';
const OUT = 'docs/screenshots';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

await mkdir(OUT, { recursive: true });

async function shot({ path, name, lang = 'ar', fill, submit, width = 1440, height = 1000 }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument((code) => localStorage.setItem('sakinah:lang', code), lang);
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  if (fill) await fill(page);
  if (submit) {
    await page.click('button[type="submit"]');
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
  const alert = await page.$eval('body', (body) => {
    const node = body.querySelector('[role="alert"], [id$="-error"]');
    return node ? node.textContent.trim() : null;
  });
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`${name}: ${alert ?? 'no message shown'}`);
  await page.close();
}

async function fillSignIn(page) {
  await page.type('#email', 'abdullah@example.com');
  await page.type('#password', 'wrongpass1');
}

async function fillRegister(page) {
  await page.type('#fullName', 'عبد الوهاب');
  await page.type('#email', 'abdullah@example.com');
  await page.type('#password', 'short');
}

if (MODE === 'static') {
  await shot({ path: '/signin', name: 'auth-signin-ar' });
  await shot({ path: '/register', name: 'auth-register-ar', submit: true });
  await shot({ path: '/verify?email=abdullah%40example.com', name: 'auth-verify-ar', submit: true });
  await shot({ path: '/forgot', name: 'auth-forgot-ar' });
  await shot({ path: '/reset', name: 'auth-reset-ar', submit: true });
  await shot({ path: '/signin', name: 'auth-signin-en', lang: 'en' });
  await shot({ path: '/register', name: 'auth-register-phone-ar', width: 390, height: 844 });
} else {
  await shot({ path: '/signin', name: 'auth-signin-server-down-ar', fill: fillSignIn, submit: true });
  await shot({ path: '/register', name: 'auth-register-server-down-ar', fill: fillRegister, submit: true });
}

await browser.close();
