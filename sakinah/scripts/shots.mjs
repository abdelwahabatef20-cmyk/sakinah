/**
 * Screenshot runner for design review.
 *
 * Loads the built app in headless Chrome, sets the stored language and theme
 * before the first paint, and writes one PNG per job. Used to produce the
 * screenshots attached to each phase report, and to check a change visually
 * before claiming it works.
 *
 * Usage: node scripts/shots.mjs [jobs.json]
 */
import fs from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const OUT = process.env.OUT ?? 'docs/shots';
const jobsPath = process.argv[2] ?? 'scripts/shots.json';

const jobs = JSON.parse(await fs.readFile(jobsPath, 'utf8'));
await fs.mkdir(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--font-render-hinting=none',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const problems = [];

for (const job of jobs) {
  const page = await browser.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${job.name}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`${job.name}: ${error.message}`));
  await page.setViewport({
    width: job.w ?? 1440,
    height: job.h ?? 900,
    deviceScaleFactor: job.dsf ?? 2,
  });
  await page.evaluateOnNewDocument(
    (lang, theme) => {
      // The app stores these as raw strings (see src/lib/storage.js).
      localStorage.setItem('sakinah:theme', theme);
      localStorage.setItem('sakinah:lang', lang);
    },
    job.lang ?? 'ar',
    job.theme ?? 'light',
  );

  await page.goto(BASE + job.path, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((resolve) => setTimeout(resolve, job.wait ?? 450));

  for (const action of job.actions ?? []) {
    if (action.click) {
      await page.click(action.click);
    }
    if (action.scroll !== undefined) {
      await page.evaluate((y) => window.scrollTo(0, y), action.scroll);
    }
    if (action.wait) {
      await new Promise((resolve) => setTimeout(resolve, action.wait));
    }
  }

  await page.screenshot({
    path: `${OUT}/${job.name}.png`,
    fullPage: Boolean(job.fullPage),
  });
  console.log(`shot ${job.name}`);
  await page.close();
}

await browser.close();

if (problems.length) {
  console.log('--- console problems ---');
  for (const problem of [...new Set(problems)]) console.log(problem);
} else {
  console.log('no console errors');
}
