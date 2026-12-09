/**
 * Builds the bundled Quran dataset used by the app.
 *
 * Source: Al Quran Cloud (https://alquran.cloud) - the Uthmanic script edition
 * (quran-uthmani, King Fahd Complex text) plus the Sahih International
 * translation (en.sahih). The data is downloaded once at build-prep time and
 * written into public/data/quran, so the running app never calls a live API.
 *
 * Output:
 *   public/data/quran/index.json      -> 114 surah records + totals (small, eager)
 *   public/data/quran/surahs/NNN.json -> one file per surah (lazy loaded)
 *
 * Re-run with `npm run data:quran`.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'data', 'quran');

const AR_EDITION = 'quran-uthmani';
const EN_EDITION = 'en.sahih';

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

console.log('downloading editions...');
const [ar, en] = await Promise.all([
  getJson(`https://api.alquran.cloud/v1/quran/${AR_EDITION}`),
  getJson(`https://api.alquran.cloud/v1/quran/${EN_EDITION}`),
]);

if (ar.data.surahs.length !== 114) throw new Error('unexpected surah count');
if (en.data.surahs.length !== 114) throw new Error('unexpected translation count');

/** The basmala exactly as it appears in Al-Fatiha 1:1, used to strip it from
 *  the first ayah of every other surah (it is a header there, not an ayah). */
const BASMALA = ar.data.surahs[0].ayahs[0].text.trim();

await mkdir(path.join(OUT, 'surahs'), { recursive: true });

const index = [];
let ayahTotal = 0;
let pageTotal = 0;

for (let i = 0; i < 114; i++) {
  const s = ar.data.surahs[i];
  const t = en.data.surahs[i];
  if (s.number !== t.number) throw new Error(`surah mismatch at ${s.number}`);

  const ayahs = s.ayahs.map((a, idx) => {
    let text = a.text.trim();
    if (s.number !== 1 && s.number !== 9 && idx === 0 && text.startsWith(BASMALA)) {
      text = text.slice(BASMALA.length).trim();
    }
    return {
      numberInSurah: a.numberInSurah,
      globalNumber: a.number,
      text,
      translation: (t.ayahs[idx]?.text ?? '').trim(),
      juz: a.juz,
      page: a.page,
      hizbQuarter: a.hizbQuarter,
      sajda: Boolean(a.sajda),
    };
  });

  ayahTotal += ayahs.length;
  pageTotal = Math.max(pageTotal, ayahs[ayahs.length - 1].page);

  // The provider prefixes the Arabic name with "سُورَةُ" ("Surah of"); the UI
  // adds its own label, so keep the bare name.
  const cleanName = s.name
    .replace(/^سُورَةُ\s+/, '')
    .replace(/[\u064B-\u0652]$/, '') // drop the trailing case ending
    .trim();

  const record = {
    number: s.number,
    name: cleanName,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    revelationType: s.revelationType,
    numberOfAyahs: s.ayahs.length,
    firstJuz: ayahs[0].juz,
    ayahs,
  };

  const file = `${String(s.number).padStart(3, '0')}.json`;
  await writeFile(path.join(OUT, 'surahs', file), JSON.stringify(record));

  index.push({
    number: s.number,
    name: cleanName,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    revelationType: s.revelationType,
    numberOfAyahs: s.ayahs.length,
    firstJuz: ayahs[0].juz,
  });
}

const meta = {
  source: {
    text: 'Al Quran Cloud - quran-uthmani (Uthmanic script, King Fahd Complex)',
    translation: 'Al Quran Cloud - en.sahih (Sahih International)',
    retrieved: new Date().toISOString().slice(0, 10),
  },
  basmala: BASMALA,
  totals: {
    surahs: 114,
    ayahs: ayahTotal,
    juz: 30,
    hizb: 60,
    pages: pageTotal,
  },
  surahs: index,
};

/**
 * A small curated set of well-known verses for the "verse of the day" card.
 * Text is copied from the bundled surah files above (never hand-typed), so it
 * stays identical to what the reader shows.
 */
const CURATED = [
  [2, 286], [13, 28], [94, 5], [2, 152], [3, 139], [65, 3],
  [39, 53], [2, 186], [29, 69], [17, 82], [48, 4], [24, 35],
];

const verses = [];
for (const [surahNo, ayahNo] of CURATED) {
  const file = path.join(OUT, 'surahs', `${String(surahNo).padStart(3, '0')}.json`);
  const surah = JSON.parse(await readFile(file, 'utf8'));
  const ayah = surah.ayahs.find((a) => a.numberInSurah === ayahNo);
  if (!ayah) throw new Error(`curated verse ${surahNo}:${ayahNo} not found`);
  verses.push({
    surahNumber: surahNo,
    ayahNumber: ayahNo,
    surahName: surah.name,
    surahEnglishName: surah.englishName,
    text: ayah.text,
    translation: ayah.translation,
    juz: ayah.juz,
  });
}
await writeFile(path.join(OUT, 'verses.json'), JSON.stringify(verses));

await writeFile(path.join(OUT, 'index.json'), JSON.stringify(meta));
console.log(
  `wrote 114 surah files + index.json (${ayahTotal} ayahs, ${pageTotal} pages, basmala ${BASMALA.length} chars)`,
);
