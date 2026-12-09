/**
 * The authoring screens: a real draft typed through the form, and the publish
 * that the licence gate refuses, in both languages.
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
await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 2 });

async function clickByText(label) {
  const handle = await page.evaluateHandle(
    (text) => [...document.querySelectorAll('button')].find((button) => button.textContent.trim().includes(text)) ?? null,
    label,
  );
  const element = handle.asElement();
  if (!element) throw new Error(`no button containing "${label}"`);
  await element.click();
  await wait(400);
}

async function typeInto(id, value) {
  await page.click(`#${id}`, { clickCount: 3 });
  await page.type(`#${id}`, value);
}

const shot = async (name) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(250);
  await page.screenshot({ path: `${OUT}/${name}` });
};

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

await page.goto(`${BASE}/admin/authoring`, { waitUntil: 'networkidle0' });
await wait(1500);

// A real entry, typed through the form the way an admin would.
await clickByText('إضافة الأحاديث');
await wait(600);
await typeInto('hadith-numberInBook', '9001');
await typeInto('hadith-textAr', 'مَن كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت');
await typeInto('hadith-narrator', 'أبو هريرة');
await typeInto('hadith-grade', 'صحيح');
await typeInto('hadith-gradeBy', 'البخاري ومسلم');
await typeInto('hadith-sourceName', 'صحيح البخاري، الطبعة الأميرية');
await typeInto('hadith-sourceUrl', 'https://example.org/bukhari-amiri');
await typeInto('hadith-termsNote', 'الطبعة الأميرية: ملك عام');
await wait(300);
await page.evaluate(() => { const form = document.querySelector('form'); if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 84); });
await wait(300);
await page.screenshot({ path: `${OUT}/admin-authoring-form-ar.png` });

await clickByText('حفظ كمسودة');
await wait(1400);
await page.evaluate(() => { const form = document.querySelector('form'); if (form) window.scrollTo(0, form.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 24); });
await wait(300);
await page.screenshot({ path: `${OUT}/admin-authoring-saved-ar.png` });

// The list, with the draft at the top and who wrote it.
await clickByText('إلغاء');
await wait(600);
await shot('admin-authoring-ar.png');

// The same screen for the other two types: one form, three shapes.
await clickByText('التفسير');
await wait(900);
await shot('admin-authoring-tafsir-ar.png');
await clickByText('الأذكار');
await wait(900);
await shot('admin-authoring-azkar-ar.png');
await clickByText('الأحاديث');
await wait(900);

// The publish the gate refuses: this row's licence row is still unverified.
await clickByText('نشر');
await wait(1200);
await page.evaluate(() => { const form = document.querySelector('form'); if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 84); });
await shot('admin-authoring-blocked-ar.png');

await page.evaluate(() => localStorage.setItem('sakinah:lang', 'en'));
await page.goto(`${BASE}/admin/authoring`, { waitUntil: 'networkidle0' });
await wait(1500);
await shot('admin-authoring-en.png');
await clickByText('New Hadith entry');
await wait(600);
await page.evaluate(() => { const form = document.querySelector('form'); if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 84); });
await wait(300);
await page.screenshot({ path: `${OUT}/admin-authoring-form-en.png` });

console.log(await page.evaluate(() => document.body.innerText.slice(0, 400).replace(/\n/g, ' | ')));
await browser.close();
