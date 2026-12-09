/**
 * Every string the app asks for, checked against the dictionary.
 *
 * A key that is used but never defined renders as its own name in capitals
 * (HADITH.SOURCES), which is exactly the sort of thing that reaches a reader.
 * This reads the source, collects every literal `t('...')` key, and reports what
 * either language is missing. Template keys are counted separately because their
 * name is built at runtime and cannot be checked here.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { ar, en } from '../src/i18n/dictionary.js';

const SRC = 'src';
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (/\.(jsx?|mjs)$/.test(entry.name)) files.push(full);
  }
}

await walk(SRC);

const used = new Map();
let templateKeys = 0;

for (const file of files) {
  if (file.includes('dictionary.js')) continue;
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(/\bt\(\s*'([^'\\]+)'/g)) {
    const key = match[1];
    if (!used.has(key)) used.set(key, []);
    used.get(key).push(file);
  }
  templateKeys += [...text.matchAll(/\bt\(\s*`/g)].length;
}

const missingAr = [];
const missingEn = [];
for (const [key, where] of used) {
  if (!(key in ar)) missingAr.push([key, where[0]]);
  if (!(key in en)) missingEn.push([key, where[0]]);
}

const arOnly = Object.keys(ar).filter((key) => !(key in en));
const unused = Object.keys(ar).filter((key) => !used.has(key));

console.log('KEYS USED', used.size, 'IN AR', Object.keys(ar).length, 'IN EN', Object.keys(en).length);
console.log('TEMPLATE KEYS SKIPPED', templateKeys);
console.log('MISSING IN AR', missingAr.length);
for (const [key, where] of missingAr) console.log('  ar:', key, 'used in', where);
console.log('MISSING IN EN', missingEn.length);
for (const [key, where] of missingEn) console.log('  en:', key, 'used in', where);
console.log('IN AR BUT NOT EN', arOnly.length, arOnly.slice(0, 20));
console.log('DEFINED BUT NEVER USED', unused.length, unused.slice(0, 30));

if (missingAr.length || missingEn.length || arOnly.length) process.exitCode = 1;
