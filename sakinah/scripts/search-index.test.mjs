import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { buildSearchIndex } from './search-index.mjs';

/** A tiny dataset with the same shape as the real one. */
async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'sakinah-index-'));
  const write = async (file, value) => {
    const full = path.join(root, file);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, JSON.stringify(value));
  };

  await write('data/quran/index.json', {
    surahs: [{ number: 1, name: 'ٱلْفَاتِحَة', englishName: 'Al-Faatiha' }],
  });
  await write('data/quran/surahs/001.json', {
    ayahs: [{ numberInSurah: 2, text: 'ٱلْحَمْدُ لِلَّهِ', translation: 'All praise is due to Allah' }],
  });
  await write('data/hadith/index.json', {
    collections: [{ id: 'nawawi', nameAr: 'الأربعون النووية', nameEn: 'Forty Hadith of an-Nawawi' }],
  });
  await write('data/hadith/nawawi.json', {
    sections: [{ id: 1, hadiths: [{ number: 1, textAr: 'إنما الأعمال بالنيات' }] }],
  });
  await write('data/tafsir/index.json', { editions: [{ id: 'ar-tafsir-al-mukhtasar' }] });
  await write('data/tafsir/ar-tafsir-al-mukhtasar/001.json', [{ ayah: 2, text: 'الحمد لله الثناء' }]);
  await write('data/azkar/index.json', {
    categories: [{ slug: 'before-sleep', nameAr: 'أذكار النوم', nameEn: 'Before sleep' }],
  });
  await write('data/azkar/before-sleep.json', [{ textAr: 'باسمك اللهم أموت وأحيا' }]);

  return root;
}

test('every published section becomes a shard with one row per entry', async () => {
  const root = await fixture();
  const { manifest, shards } = await buildSearchIndex({ root });
  const keys = JSON.parse(manifest).groups.map((group) => group.key);
  assert.deepEqual(keys, ['quran', 'hadith', 'tafsir', 'azkar']);
  assert.equal(JSON.parse(shards.quran).rows.length, 1);
  assert.equal(JSON.parse(shards.hadith).rows.length, 1);
  assert.equal(JSON.parse(shards.tafsir).rows.length, 1);
  assert.equal(JSON.parse(shards.azkar).rows.length, 1);
});

test('a withheld section is not in the index at all', async () => {
  const root = await fixture();
  const { manifest, shards, skipped } = await buildSearchIndex({ root, withheld: ['data/hadith'] });
  const keys = JSON.parse(manifest).groups.map((group) => group.key);
  assert.equal(keys.includes('hadith'), false);
  assert.equal('hadith' in shards, false);
  assert.deepEqual(skipped, ['hadith']);
});

test('a row carries the text a reader sees, never the withheld translation', async () => {
  const root = await fixture();
  const { shards } = await buildSearchIndex({ root });
  const [row] = JSON.parse(shards.quran).rows;
  const [id, titleAr, titleEn, text, link] = row;
  assert.equal(id, '1:2');
  assert.equal(text, 'ٱلْحَمْدُ لِلَّهِ');
  assert.equal(link, '/quran/1?ayah=2');
  assert.ok(titleAr.includes('آية'));
  assert.ok(titleEn.includes('ayah'));
});

test('a missing dataset leaves the section out instead of failing the build', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sakinah-empty-'));
  const { manifest, shards } = await buildSearchIndex({ root });
  assert.deepEqual(JSON.parse(manifest).groups, []);
  assert.deepEqual(Object.keys(shards), []);
});
