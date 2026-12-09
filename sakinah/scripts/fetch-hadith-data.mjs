/**
 * Builds the bundled Hadith library.
 *
 * Source: fawazahmed0/hadith-api (https://github.com/fawazahmed0/hadith-api),
 * a public mirror of the major collections with Arabic text, English
 * translation, book/section structure and authenticity grades. Downloaded once
 * here and written into public/data/hadith so the app needs no live API.
 *
 * Scope for stage 1: the first sections (kutub) of the six canonical
 * collections, plus the two complete forty-hadith collections (Nawawi, Qudsi).
 * Re-run with `npm run data:hadith` to widen or narrow the selection.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'data', 'hadith');
const BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';

/** `sections: n` keeps the first n non-empty sections; `all` keeps everything. */
const COLLECTIONS = [
  { id: 'bukhari', nameAr: 'صحيح البخاري', nameEn: 'Sahih al-Bukhari', sections: 3 },
  { id: 'muslim', nameAr: 'صحيح مسلم', nameEn: 'Sahih Muslim', sections: 3 },
  { id: 'abudawud', nameAr: 'سنن أبي داود', nameEn: 'Sunan Abu Dawud', sections: 3 },
  { id: 'tirmidhi', nameAr: 'سنن الترمذي', nameEn: 'Jami\u2018 at-Tirmidhi', sections: 3 },
  { id: 'nasai', nameAr: 'سنن النسائي', nameEn: 'Sunan an-Nasa\u2019i', sections: 3 },
  { id: 'ibnmajah', nameAr: 'سنن ابن ماجه', nameEn: 'Sunan Ibn Majah', sections: 3 },
  { id: 'nawawi', nameAr: 'الأربعون النووية', nameEn: 'Forty Hadith of an-Nawawi', sections: 'all' },
  { id: 'qudsi', nameAr: 'الأحاديث القدسية', nameEn: 'Forty Hadith Qudsi', sections: 'all' },
];

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

const stripHtml = (s) =>
  String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

await mkdir(OUT, { recursive: true });

const index = [];
let total = 0;

for (const meta of COLLECTIONS) {
  const [ar, en] = await Promise.all([
    getJson(`${BASE}/ara-${meta.id}.min.json`),
    getJson(`${BASE}/eng-${meta.id}.min.json`),
  ]);

  const enById = new Map();
  for (const h of en.hadiths) enById.set(String(h.hadithnumber), h);

  // Section ids are 1..N in reading order ("0" is the collection itself).
  const sectionIds = Object.keys(ar.metadata.sections)
    .filter((k) => k !== '0')
    .map(Number)
    .sort((a, b) => a - b);
  const keep = meta.sections === 'all' ? sectionIds : sectionIds.slice(0, meta.sections);

  const sections = keep.map((id) => {
    const hadiths = ar.hadiths
      .filter((h) => Number(h.reference?.book) === id)
      .map((h) => {
        const translated = enById.get(String(h.hadithnumber));
        const grade = (h.grades ?? [])[0];
        return {
          number: h.hadithnumber,
          textAr: h.text.trim(),
          textEn: (translated?.text ?? '').trim(),
          grade: grade ? { ar: stripHtml(grade.grade), en: stripHtml(grade.grade) } : null,
          gradeBy: grade?.name ? stripHtml(grade.name) : null,
        };
      });
    return {
      id,
      nameAr: stripHtml(ar.metadata.sections[String(id)]),
      nameEn: stripHtml(en.metadata.sections?.[String(id)] ?? ''),
      hadiths,
    };
  });

  const count = sections.reduce((n, s) => n + s.hadiths.length, 0);
  total += count;

  const record = {
    id: meta.id,
    nameAr: meta.nameAr,
    nameEn: meta.nameEn,
    sourceUrl: `https://github.com/fawazahmed0/hadith-api`,
    sections,
  };
  await writeFile(path.join(OUT, `${meta.id}.json`), JSON.stringify(record));

  index.push({
    id: meta.id,
    nameAr: meta.nameAr,
    nameEn: meta.nameEn,
    hadithCount: count,
    sectionCount: sections.length,
    sectionNames: sections.map((s) => s.nameAr),
  });
  console.log(`${meta.id}: ${sections.length} sections, ${count} hadiths`);
}

await writeFile(
  path.join(OUT, 'index.json'),
  JSON.stringify({
    source: {
      name: 'hadith-api (fawazahmed0)',
      url: 'https://github.com/fawazahmed0/hadith-api',
      retrieved: new Date().toISOString().slice(0, 10),
    },
    note: 'Stage 1 bundles the opening books of each canonical collection plus the complete Nawawi and Qudsi forty.',
    collections: index,
  }),
);
console.log(`wrote index.json, ${total} hadiths total`);
