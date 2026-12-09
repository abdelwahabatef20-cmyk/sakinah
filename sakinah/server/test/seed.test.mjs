/**
 * The seed must not withhold scripture.
 *
 * A seed row with an unverified licence looks harmless and is not: the importer
 * reads an uncleared licence as a decision about that verse, imports the text
 * and leaves it out of every API response. That is how Al-Baqarah 1 came to be
 * missing from the API on a fresh install while the reader still showed it.
 * The seed's job is roles, permissions and one cleared surah; the gate is
 * demonstrated by the withheld collections and by the tests.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../prisma/seed.js', import.meta.url), 'utf8');

test('the seed creates no unverified licence', () => {
  assert.equal(
    /status:\s*'unverified'/.test(source),
    false,
    'an unverified licence in the seed silently withholds that verse from the API on every fresh install',
  );
});

test('the seed seeds one surah and no demonstration verse', () => {
  assert.equal(/seedBlockedVerse/.test(source), false);
  assert.match(source, /seedSurah\(\)/);
  assert.match(source, /await seedAccess\(\);/);
});
