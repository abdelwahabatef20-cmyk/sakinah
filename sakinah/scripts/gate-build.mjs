/**
 * Applies the publication gate to a finished build.
 *
 * Vite copies everything in public/ into dist/, so a collection the licence
 * gate has not cleared would be served by any static host unless it is taken
 * out here. This runs as part of `npm run build`.
 *
 *   node scripts/gate-build.mjs            remove what must not ship
 *   node scripts/gate-build.mjs --verify   change nothing, fail if anything
 *                                          gated is still in dist/
 *
 * The flags live in .env (see .env.example) and default to off.
 */
import { loadEnv } from 'vite';
import { readdir, readFile, stat, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

import {
  GATED_DIRECTORIES,
  TRANSLATION_FLAG,
  isPublished,
  stripTranslation,
} from './publication-gate.mjs';

const DIST = 'dist';
const verifyOnly = process.argv.includes('--verify');
// .env values first, then anything exported in the shell wins (vite's loadEnv
// merges process.env over the files when the prefix is empty).
const env = loadEnv(process.env.NODE_ENV === 'development' ? 'development' : 'production', process.cwd(), '');

const exists = async (target) => {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
};

const problems = [];
const withheld = [];
const shipped = [];

for (const gate of GATED_DIRECTORIES) {
  const target = path.join(DIST, gate.dir);
  if (!(await exists(target))) continue;
  if (isPublished(env, gate.flag)) {
    shipped.push(gate.label);
  } else if (verifyOnly) {
    problems.push(`${gate.dir} is in the build but ${gate.flag} is not true`);
  } else {
    await rm(target, { recursive: true, force: true });
    withheld.push(gate.label);
  }
}

// The English translation ships inside each surah file. The API leaves it out
// until its own licence is cleared, so the bundle has to do the same.
let strippedRows = 0;
let strippedFiles = 0;
const quranDir = path.join(DIST, 'data', 'quran');
const translationOn = isPublished(env, TRANSLATION_FLAG);

if (!translationOn && (await exists(quranDir))) {
  const targets = [path.join(quranDir, 'verses.json')];
  const surahDir = path.join(quranDir, 'surahs');
  if (await exists(surahDir)) {
    for (const file of await readdir(surahDir)) {
      if (file.endsWith('.json')) targets.push(path.join(surahDir, file));
    }
  }
  for (const target of targets) {
    if (!(await exists(target))) continue;
    const data = JSON.parse(await readFile(target, 'utf8'));
    const changed = stripTranslation(data);
    if (!changed) continue;
    if (verifyOnly) {
      problems.push(`${path.relative(DIST, target)} still carries ${changed} translations`);
      continue;
    }
    await writeFile(target, JSON.stringify(data));
    strippedRows += changed;
    strippedFiles += 1;
  }
}

const summary = [
  'Publication gate',
  `  withheld collections: ${withheld.length ? withheld.join(', ') : 'none'}`,
  `  shipped collections:  ${shipped.length ? shipped.join(', ') : 'none'}`,
  translationOn
    ? '  translation: published'
    : `  translation: withheld (${strippedRows} ayahs in ${strippedFiles} files)`,
];

if (verifyOnly) {
  if (problems.length) {
    console.error([...summary, '  FAILED:', ...problems.map((p) => `    - ${p}`)].join('\n'));
    process.exit(1);
  }
  console.log([...summary, '  verified: nothing gated is in the build'].join('\n'));
} else {
  console.log(summary.join('\n'));
}
