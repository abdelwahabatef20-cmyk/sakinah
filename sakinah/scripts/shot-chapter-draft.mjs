/**
 * One draft hadith typed through the real authoring form, so the Arabic list
 * shows the chapter name the reader-side screen would show (كتاب الطهارة).
 * The draft is private and is removed again after the shot; nothing is published.
 */
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
const BOOK = process.env.BOOK_ID;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('sakinah:lang', 'ar'));
await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle0' });
await page.type('#email', 'admin@sakinah.test');
await page.type('#password', 'sakinah-admin-2026');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.click('button[type="submit"]')]);
await wait(800);

async function clickByText(label) {
  const handle = await page.evaluateHandle((text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().includes(text)) ?? null, label);
  const element = handle.asElement();
  if (!element) throw new Error('no button containing ' + label);
  await element.click();
  await wait(400);
}
const typeInto = async (id, value) => { await page.click('#' + id, { clickCount: 3 }); await page.type('#' + id, value); };

await page.goto(`${BASE}/admin/authoring`, { waitUntil: 'networkidle0' });
await wait(1500);
await clickByText('إضافة الأحاديث');
await wait(700);
await page.select('#hadith-parent', BOOK);
await typeInto('hadith-numberInBook', '9002');
await typeInto('hadith-textAr', 'الطهور شطر الإيمان');
await typeInto('hadith-narrator', 'أبو مالك الأشعري');
await typeInto('hadith-grade', 'صحيح');
await typeInto('hadith-gradeBy', 'مسلم');
await typeInto('hadith-sourceName', 'صحيح مسلم، طبعة تركيا');
await typeInto('hadith-sourceUrl', 'https://example.org/chapter-shot');
await typeInto('hadith-termsNote', 'ملك عام');
await clickByText('حفظ كمسودة');
await wait(1500);
await clickByText('إلغاء');
await wait(900);
await page.evaluate(() => window.scrollTo(0, 0));
await wait(300);
await page.screenshot({ path: `${OUT}/authoring-ar-chapters.png` });
console.log('authoring list:', (await page.evaluate(() => document.body.innerText)).slice(0, 700).replace(/\n/g, ' | '));
await browser.close();
