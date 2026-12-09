/**
 * End-to-end check for the reader's saved data: select text, save a highlight,
 * add a bookmark, and confirm both survive a reload. Run against a preview
 * server (npm run build && npx vite preview --port 4173).
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});

await page.goto(`${BASE}/quran/67`, { waitUntil: 'networkidle0' });
await page.evaluate(() => {
  localStorage.setItem('sakinah:lang', 'ar');
  localStorage.setItem('sakinah:theme', 'light');
});
await page.reload({ waitUntil: 'networkidle0' });

// 1. select part of verse 2 and save a highlight
await page.evaluate(() => {
  const ayah = document.querySelector('[data-ayah="2"] .quran');
  const walker = document.createTreeWalker(ayah, NodeFilter.SHOW_TEXT);
  const first = walker.nextNode();
  const range = document.createRange();
  range.setStart(first, 5);
  range.setEnd(first, 28);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  ayah.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
});
await new Promise((resolve) => setTimeout(resolve, 300));
const barVisible = await page.evaluate(() => Boolean(document.querySelector('.fixed.inset-x-0 button')));
await page.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')];
  const save = buttons.find((button) => button.textContent.trim() === 'حفظ');
  save?.click();
});
await new Promise((resolve) => setTimeout(resolve, 400));

// 2. add a bookmark on verse 3
await page.evaluate(() => {
  const ayah = document.querySelector('[data-ayah="3"]');
  const button = ayah.querySelector('button[aria-label="إضافة علامة"]');
  button?.click();
});
await new Promise((resolve) => setTimeout(resolve, 400));
await page.evaluate(() => {
  const save = [...document.querySelectorAll('button')].find(
    (button) => button.textContent.trim() === 'حفظ',
  );
  save?.click();
});
await new Promise((resolve) => setTimeout(resolve, 400));

const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sakinah:library:v1') ?? '{}'));

// 3. reload and confirm both are still drawn
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((resolve) => setTimeout(resolve, 600));
const afterReload = await page.evaluate(() => ({
  marks: document.querySelectorAll('mark.hl').length,
  bookmarkCount: (JSON.parse(localStorage.getItem('sakinah:library:v1') ?? '{}').bookmarks ?? [])
    .length,
}));

await page.screenshot({ path: 'docs/shots/reader-highlight-ar-light.png' });

console.log(
  JSON.stringify(
    {
      selectionBarShown: barVisible,
      highlights: stored.highlights?.length ?? 0,
      bookmarks: stored.bookmarks?.length ?? 0,
      sessions: stored.sessions?.length ?? 0,
      marksAfterReload: afterReload.marks,
      bookmarkCountAfterReload: afterReload.bookmarkCount,
      errors,
    },
    null,
    1,
  ),
);
await browser.close();
