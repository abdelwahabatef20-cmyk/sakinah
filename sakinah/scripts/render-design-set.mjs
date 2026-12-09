/**
 * Renders the design-set mockups to PNG.
 *
 * Reads the manifest written by docs/mockups/build_design_set.py, opens each
 * page in headless Chrome at the requested viewport, and writes a full-page
 * screenshot. Fails loudly on any page error or missing output.
 *
 * Usage: node scripts/render-design-set.mjs [jobs.json]
 */
import fs from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const jobsPath = process.argv[2] ?? 'docs/design-set-jobs.json';
const jobs = JSON.parse(await fs.readFile(jobsPath, 'utf8'));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'],
});

const problems = [];
for (const job of jobs) {
  const page = await browser.newPage();
  page.on('pageerror', (error) => problems.push(`${job.out}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${job.out}: ${message.text()}`);
  });
  await page.setViewport({ width: job.w, height: job.h, deviceScaleFactor: job.dsf });
  await page.goto('file://' + job.src, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((resolve) => setTimeout(resolve, job.wait ?? 200));
  await page.screenshot({ path: job.out, fullPage: job.fullPage !== false });
  await page.close();
}
await browser.close();

if (problems.length) {
  console.error('problems:\n' + problems.join('\n'));
  process.exit(1);
}
console.log(`rendered ${jobs.length} pages with no console errors`);
