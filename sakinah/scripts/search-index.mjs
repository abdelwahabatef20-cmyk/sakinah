/**
 * The search index the static bundle carries.
 *
 * The app searches the datasets it ships, so the search needs a shape it can
 * read once and match many times: one flat list of rows per section, with the
 * link that opens each one. It is built from the files that are actually in the
 * build, after the publication gate has removed what must not ship, so a
 * section that was withheld cannot be found by searching for it.
 *
 * `npm run build` writes it into dist/data/search; the dev server serves the
 * same thing from public/data (see vite.config.js).
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** The sections a reader can search, in the order the screen shows them. */
export const SEARCH_GROUPS = ['quran', 'hadith', 'tafsir', 'azkar'];

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arabicNumber = (value) => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);

const pad = (number) => String(number).padStart(3, '0');

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    // A missing dataset is the gate working, not a broken build.
    return null;
  }
}

/** Every ayah, linked to the reader at that verse. */
async function quranRows(root) {
  const index = await readJson(path.join(root, 'data/quran/index.json'));
  if (!index) return [];
  const rows = [];
  for (const surah of index.surahs ?? []) {
    const file = await readJson(path.join(root, `data/quran/surahs/${pad(surah.number)}.json`));
    for (const ayah of file?.ayahs ?? []) {
      rows.push([
        `${surah.number}:${ayah.numberInSurah}`,
        `سورة ${surah.name} · آية ${arabicNumber(ayah.numberInSurah)}`,
        `${surah.englishName} · ayah ${ayah.numberInSurah}`,
        ayah.text,
        `/quran/${surah.number}?ayah=${ayah.numberInSurah}`,
      ]);
    }
  }
  return rows;
}

/** Every hadith, linked to its collection. */
async function hadithRows(root) {
  const index = await readJson(path.join(root, 'data/hadith/index.json'));
  if (!index) return [];
  const rows = [];
  for (const collection of index.collections ?? []) {
    const book = await readJson(path.join(root, `data/hadith/${collection.id}.json`));
    for (const section of book?.sections ?? []) {
      for (const hadith of section.hadiths ?? []) {
        const text = hadith.textAr ?? hadith.text ?? '';
        if (!text) continue;
        rows.push([
          `${collection.id}:${hadith.number}`,
          `${collection.nameAr} · حديث ${arabicNumber(hadith.number)}`,
          `${collection.nameEn} · hadith ${hadith.number}`,
          text,
          `/hadith/${collection.id}?hadith=${hadith.number}`,
        ]);
      }
    }
  }
  return rows;
}

/** Every ayah's commentary, linked to its surah in the tafsir reader. */
async function tafsirRows(root) {
  const index = await readJson(path.join(root, 'data/tafsir/index.json'));
  const quranIndex = await readJson(path.join(root, 'data/quran/index.json'));
  if (!index || !quranIndex) return [];
  const rows = [];
  for (const edition of index.editions ?? []) {
    for (const surah of quranIndex.surahs ?? []) {
      const file = await readJson(path.join(root, `data/tafsir/${edition.id}/${pad(surah.number)}.json`));
      for (const entry of file ?? []) {
        if (!entry?.text) continue;
        rows.push([
          `${edition.id}:${surah.number}:${entry.ayah}`,
          `تفسير سورة ${surah.name} · آية ${arabicNumber(entry.ayah)}`,
          `${surah.englishName} · tafsir, ayah ${entry.ayah}`,
          entry.text,
          `/tafsir/${edition.id}?surah=${surah.number}`,
        ]);
      }
    }
  }
  return rows;
}

/** Every zikr, linked to its category. */
async function azkarRows(root) {
  const index = await readJson(path.join(root, 'data/azkar/index.json'));
  if (!index) return [];
  const rows = [];
  for (const category of index.categories ?? []) {
    const file = await readJson(path.join(root, `data/azkar/${category.slug}.json`));
    for (const [position, zikr] of (file ?? []).entries()) {
      if (!zikr?.textAr) continue;
      rows.push([
        `${category.slug}:${position + 1}`,
        category.nameAr,
        category.nameEn,
        zikr.textAr,
        `/azkar/${category.slug}`,
      ]);
    }
  }
  return rows;
}

const BUILDERS = {
  quran: quranRows,
  hadith: hadithRows,
  tafsir: tafsirRows,
  azkar: azkarRows,
};

/**
 * Builds the manifest and one shard per published section.
 *
 * `withheld` is the list of data directories the gate keeps out of the build
 * (`data/hadith`, ...). A section in that list is not built at all, so the
 * screen can tell "not published yet" from "nothing matched".
 */
export async function buildSearchIndex({ root, withheld = [] }) {
  const groups = [];
  const shards = {};
  const skipped = [];

  for (const key of SEARCH_GROUPS) {
    if (withheld.includes(`data/${key}`)) {
      skipped.push(key);
      continue;
    }
    const rows = await BUILDERS[key](root);
    if (!rows.length) {
      skipped.push(key);
      continue;
    }
    groups.push({ key, shard: `${key}.json`, rows: rows.length });
    shards[key] = JSON.stringify({ group: key, rows });
  }

  const manifest = JSON.stringify({
    version: 1,
    generated: new Date().toISOString().slice(0, 10),
    groups,
  });

  return { manifest, shards, skipped };
}
