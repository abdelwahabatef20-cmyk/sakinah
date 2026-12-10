/**
 * Writes the search index into the finished build.
 *
 * Runs after the publication gate (see package.json), so it reads exactly what
 * is about to be served: a collection the gate withheld is already gone from
 * dist/ and cannot end up in the index.
 *
 *   node scripts/build-search-index.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { loadEnv } from 'vite';

import { withheldDirectories } from './publication-gate.mjs';
import { buildSearchIndex } from './search-index.mjs';

const DIST = 'dist';
const env = loadEnv(process.env.NODE_ENV === 'development' ? 'development' : 'production', process.cwd(), '');

const { manifest, shards, skipped } = await buildSearchIndex({
  root: DIST,
  withheld: withheldDirectories(env),
});

const directory = path.join(DIST, 'data', 'search');
await mkdir(directory, { recursive: true });
await writeFile(path.join(directory, 'manifest.json'), manifest);
for (const [key, body] of Object.entries(shards)) {
  await writeFile(path.join(directory, `${key}.json`), body);
}

const groups = JSON.parse(manifest).groups;
console.log(
  [
    'Search index',
    `  sections: ${groups.length ? groups.map((group) => `${group.key} (${group.rows})`).join(', ') : 'none'}`,
    `  not searchable: ${skipped.length ? skipped.join(', ') : 'none'}`,
  ].join('\n'),
);
