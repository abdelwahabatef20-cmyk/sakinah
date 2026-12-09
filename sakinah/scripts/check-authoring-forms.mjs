/**
 * The three authoring forms, driven the way an admin drives them.
 *
 * Hadith is covered by the screenshots script. This checks the other two
 * shapes: a zikr typed and then edited, and a tafsir entry refused because the
 * ayah already has one in that edition (which is what the server enforces, and
 * the screen has to say so in Arabic rather than print the server's English).
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
page.on('pageerror', (error) => console.log('PAGEERROR', String(error).slice(0, 200)));
await page.setViewport({ width: 1440, height: 1000 });

async function clickByText(label) {
  const handle = await page.evaluateHandle(
    (text) => [...document.querySelectorAll('button')].find((button) => button.textContent.trim().includes(text)) ?? null,
    label,
  );
  const element = handle.asElement();
  if (!element) throw new Error(`no button containing "${label}"`);
  await element.click();
  await wait(500);
}

async function typeInto(id, value) {
  await page.click(`#${id}`, { clickCount: 3 });
  await page.type(`#${id}`, value);
}

const text = () => page.evaluate(() => document.body.innerText);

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
await wait(1200);

/* ---- a zikr: typed, saved as a draft, then edited ---- */
await clickByText('الأذكار');
await wait(800);
await clickByText('إضافة الأذكار');
await wait(600);
await typeInto('zikr-textAr', 'سبحان الله وبحمده، سبحان الله العظيم');
await typeInto('zikr-repeatCount', '100');
await typeInto('zikr-sourceName', 'صحيح مسلم، كتاب الذكر والدعاء');
await clickByText('حفظ كمسودة');
await wait(1400);
const saved = await text();
console.log(saved.includes('حُفظت المسودة') ? 'ok      zikr draft saved' : 'PROBLEM zikr draft not saved');
console.log(saved.includes('مسودة') ? 'ok      zikr row shows the draft state' : 'PROBLEM zikr row state missing');

await clickByText('إلغاء');
await wait(500);
await clickByText('تحرير');
await wait(600);
await typeInto('zikr-textAr', 'سبحان الله وبحمده، سبحان الله العظيم، عدد خلقه');
await clickByText('حفظ التعديل');
await wait(1400);
const edited = await text();
console.log(edited.includes('حُفظ التعديل') ? 'ok      zikr edit saved' : 'PROBLEM zikr edit not saved');
console.log(edited.includes('عدد خلقه') ? 'ok      the edited text is what the row shows' : 'PROBLEM edited text not in the row');

/* ---- a tafsir entry on an ayah that already has one ---- */
await clickByText('إلغاء');
await wait(400);
await clickByText('التفسير');
await wait(900);
await clickByText('إضافة التفسير');
await wait(600);
await typeInto('tafsir-ayahId', '1');
await typeInto('tafsir-text', 'تفسير مكرَّر للاختبار');
await typeInto('tafsir-sourceName', 'اختبار آلي');
await clickByText('حفظ كمسودة');
await wait(1400);
const refused = await text();
console.log(
  refused.includes('هذا الموضع مأخوذ بالفعل')
    ? 'ok      a taken ayah is refused in Arabic'
    : `PROBLEM taken ayah message: ${refused.slice(-300).replace(/\n/g, ' | ')}`,
);

await browser.close();
