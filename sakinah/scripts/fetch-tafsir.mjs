/**
 * Downloads the Arabic tafsir and writes it under public/data/tafsir.
 *
 * The data is a static JSON mirror (spa5k/tafsir_api, pinned to a release) of
 * the QUL resource "Arabic Al-Mukhtasar in interpreting the Noble Quran" from
 * the Tafsir Center for Quranic Studies. This script only fetches bytes and
 * records where they came from; whether they may be published is the importer's
 * licence row, not this file's opinion.
 *
 *   node scripts/fetch-tafsir.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const EDITION = 'ar-tafsir-al-mukhtasar';
const VERSION = 'v1.2.3';
const BASE = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@${VERSION}/tafsir`;
const OUT = path.join('public', 'data', 'tafsir');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

await mkdir(path.join(OUT, EDITION), { recursive: true });

let ayahCount = 0;
let surahCount = 0;

for (let number = 1; number <= 114; number += 1) {
  const rows = await getJson(`${BASE}/${EDITION}/${number}.json`);
  if (!Array.isArray(rows)) throw new Error(`surah ${number}: expected an array`);

  for (const row of rows) {
    if (row.surah !== number) throw new Error(`surah ${number}: row says surah ${row.surah}`);
    if (typeof row.text !== 'string' || !row.text.trim()) {
      throw new Error(`surah ${number} ayah ${row.ayah}: empty text`);
    }
  }

  await writeFile(
    path.join(OUT, EDITION, `${String(number).padStart(3, '0')}.json`),
    JSON.stringify(rows),
  );
  ayahCount += rows.length;
  surahCount += 1;
  process.stdout.write(`\r${surahCount}/114 surahs, ${ayahCount} ayahs`);
  await wait(60);
}

const index = {
  source: {
    name: 'Tafsir Center for Quranic Studies — Arabic Al-Mukhtasar',
    dataset: `spa5k/tafsir_api@${VERSION}`,
    datasetUrl: `https://github.com/spa5k/tafsir_api`,
    resourceUrl: 'https://qul.tarteel.ai/resources/tafsir/251',
    retrieved: new Date().toISOString().slice(0, 10),
    note: 'One passage often covers several ayahs, so neighbouring ayahs can repeat the same commentary.',
  },
  editions: [
    {
      id: EDITION,
      nameAr: 'المختصر في تفسير القرآن الكريم',
      nameEn: 'Arabic Al-Mukhtasar',
      authorAr: 'مركز تفسير للدراسات القرآنية',
      authorEn: 'Tafsir Center for Quranic Studies',
      language: 'ar',
      surahCount,
      ayahCount,
    },
  ],
};

await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
console.log(`\nwrote ${surahCount} surahs, ${ayahCount} ayahs, and index.json`);
