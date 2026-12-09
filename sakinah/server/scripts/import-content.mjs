#!/usr/bin/env node
import 'dotenv/config';
/**
 * Content importer.
 *
 * Reads the bundled dataset (public/data) and loads it into PostgreSQL through
 * Prisma: 114 surahs and their verses, the eight hadith collections, the image
 * library and the reciters the app already uses.
 *
 * Two rules it does not break:
 *   1. Nothing is published without a cleared licence row. The importer writes
 *      the licence row first and only then sets published_at, which is also what
 *      the database trigger in migration 0002 enforces.
 *   2. Quran text cannot drift. Every source file is checksummed; a file whose
 *      hash changed since the last import is refused unless --allow-drift is
 *      passed, so an edited verse cannot slip in unnoticed.
 *
 * Usage:
 *   node scripts/import-content.mjs --dry-run      # parse, validate, report (no database)
 *   node scripts/import-content.mjs                # import
 *   node scripts/import-content.mjs --allow-drift  # import even if a file changed
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const STATE_FILE = path.resolve(HERE, '../.import-state.json');

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run') || !process.env.DATABASE_URL;
const allowDrift = args.has('--allow-drift');

const LICENCES = {
  quranText: {
    sourceName: 'Al Quran Cloud (quran-uthmani)',
    sourceUrl: 'https://alquran.cloud/api',
    licenseName: 'Tanzil terms: verbatim, no modification, attribution',
    licenseUrl: 'https://tanzil.net/docs/terms',
    rightsHolder: 'King Fahd Complex for the Printing of the Holy Quran',
    termsSummary: 'Attribution required; the text must not be modified; free non-commercial redistribution.',
  },
  translation: {
    sourceName: 'Al Quran Cloud (en.sahih)',
    sourceUrl: 'https://alquran.cloud/api',
    licenseName: 'Sahih International, publisher rights',
    rightsHolder: 'Dar Abul-Qasim Publishing House',
    termsSummary: 'No written permission on file. Stored in the database, withheld from public responses until cleared.',
    status: 'unverified',
  },
  hadith: {
    sourceName: 'hadith-api (fawazahmed0)',
    sourceUrl: 'https://github.com/fawazahmed0/hadith-api',
    licenseName: 'Repository licence, provenance unresolved',
    termsSummary: 'The mirror is permissive, but the data originates from a site whose terms restrict bulk reuse. Not cleared.',
    status: 'unverified',
  },
  media: {
    sourceName: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org',
    licenseName: 'CC BY-SA (per file)',
    termsSummary: 'Per-file licence and credit recorded from the Commons metadata; attribution shown with the image.',
  },
  recitation: {
    sourceName: 'mp3quran / everyayah',
    sourceUrl: 'https://mp3quran.net',
    licenseName: 'Streaming terms, unconfirmed for redistribution',
    termsSummary: 'Public access is not a distribution right. Audio stays unpublished until written terms are on file.',
    status: 'unverified',
  },
  tafsir: {
    sourceName: 'Tafsir Center for Quranic Studies — Arabic Al-Mukhtasar',
    sourceUrl: 'https://qul.tarteel.ai/resources/tafsir/251',
    licenseName: 'No licence statement on the source page',
    licenseUrl: 'https://qul.tarteel.ai/resources/tafsir/251',
    rightsHolder: 'Tafsir Center for Quranic Studies',
    termsSummary:
      'Fetched from an MIT-licensed mirror repository (spa5k/tafsir_api), whose licence covers the repository code, not the commentary. The QUL resource page states no licence or redistribution terms. No written permission on file; withheld until cleared.',
    status: 'unverified',
  },
  azkar: {
    sourceName: 'Hisn al-Muslim — Saʿīd b. ʿAlī b. Wahf al-Qaḥṭānī',
    sourceUrl: 'https://github.com/rn0x/Adhkar-json',
    licenseName: 'No licence file in the dataset repository',
    licenseUrl: 'https://github.com/rn0x/Adhkar-json',
    rightsHolder: 'Saʿīd b. ʿAlī b. Wahf al-Qaḥṭānī',
    termsSummary:
      'The JSON mirror carries no licence file and no rights statement. The book itself is distributed free, but no written redistribution permission is on file. The dataset’s audio narration was not imported. Withheld until cleared.',
    status: 'unverified',
  },
};

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

/**
 * Some hadith fields arrive as { ar, en } instead of a string. The columns are
 * text, so pick the Arabic side and treat the dataset's "None" placeholder as
 * absent.
 */
function asText(value) {
  if (value == null) return null;
  if (typeof value === 'string') return value === 'None' || value.trim() === '' ? null : value;
  if (typeof value === 'object') return asText(value.ar ?? value.en ?? null);
  return String(value);
}

function readJson(relative) {
  const full = path.join(ROOT, relative);
  const buffer = readFileSync(full);
  return { full, relative, buffer, data: JSON.parse(buffer.toString('utf8')), hash: sha256(buffer) };
}

function loadSurahs() {
  const files = [];
  for (let number = 1; number <= 114; number += 1) {
    const file = readJson(`public/data/quran/surahs/${String(number).padStart(3, '0')}.json`);
    if (file.data.number !== number) {
      throw new Error(`${file.relative}: number ${file.data.number} does not match the filename`);
    }
    if (file.data.ayahs.length !== file.data.numberOfAyahs) {
      throw new Error(`${file.relative}: ${file.data.ayahs.length} verses but numberOfAyahs says ${file.data.numberOfAyahs}`);
    }
    files.push(file);
  }
  return files;
}

function loadHadith() {
  const index = readJson('public/data/hadith/index.json');
  const collections = index.data.collections.map((entry) => {
    const file = readJson(`public/data/hadith/${entry.id}.json`);
    const importedRows = file.data.sections.reduce((total, section) => total + section.hadiths.length, 0);
    return { entry, ...file, importedRows, claimedRows: entry.hadithCount };
  });
  return { index, collections };
}

function loadTafsir() {
  const index = readJson('public/data/tafsir/index.json');
  const edition = index.data.editions[0];
  if (!edition) throw new Error('public/data/tafsir/index.json lists no editions');
  const files = [];
  for (let number = 1; number <= 114; number += 1) {
    const file = readJson(`public/data/tafsir/${edition.id}/${String(number).padStart(3, '0')}.json`);
    if (!Array.isArray(file.data)) throw new Error(`${file.relative}: expected an array of ayah entries`);
    files.push(file);
  }
  const rows = files.reduce((total, file) => total + file.data.length, 0);
  return { index, edition, files, rows };
}

function loadAzkar() {
  const index = readJson('public/data/azkar/index.json');
  const files = index.data.categories.map((category) => ({
    category,
    ...readJson(`public/data/azkar/${category.slug}.json`),
  }));
  const rows = files.reduce((total, file) => total + file.data.length, 0);
  return { index, files, rows };
}

const RECITERS = [
  { slug: 'alafasy', nameAr: 'مشاري راشد العفاسي', nameEn: 'Mishary Rashid Alafasy', originAr: 'الكويت', originEn: 'Kuwait' },
  { slug: 'abdulbasit', nameAr: 'عبد الباسط عبد الصمد', nameEn: 'Abdul Basit Abdus Samad', originAr: 'مصر', originEn: 'Egypt' },
  { slug: 'husary', nameAr: 'محمود خليل الحصري', nameEn: 'Mahmoud Khalil Al-Husary', originAr: 'مصر', originEn: 'Egypt' },
  { slug: 'minshawi', nameAr: 'محمد صديق المنشاوي', nameEn: 'Muhammad Siddiq Al-Minshawi', originAr: 'مصر', originEn: 'Egypt' },
];

function readState() {
  if (!existsSync(STATE_FILE)) return { checksums: {} };
  return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
}

function checkDrift(files, state) {
  const drift = [];
  const next = {};
  for (const file of files) {
    next[file.relative] = file.hash;
    if (state.checksums[file.relative] && state.checksums[file.relative] !== file.hash) drift.push(file.relative);
  }
  return { drift, next };
}

async function main() {
  const surahs = loadSurahs();
  const hadith = loadHadith();
  const tafsir = loadTafsir();
  const azkar = loadAzkar();
  const images = readJson('public/data/images/index.json');
  const state = readState();
  const { drift, next } = checkDrift([...surahs, ...hadith.collections, ...tafsir.files, ...azkar.files, images], state);

  const verses = surahs.reduce((total, file) => total + file.data.ayahs.length, 0);
  const hadithRows = hadith.collections.reduce((total, file) => total + file.importedRows, 0);
  console.log('dataset', {
    surahFiles: surahs.length,
    verses,
    hadithFiles: hadith.collections.length,
    hadithRows,
    tafsirRows: tafsir.rows,
    azkarRows: azkar.rows,
    images: images.data.images.length,
    imageCategories: (images.data.categories ?? []).length,
    reciters: RECITERS.length,
  });

  const shortfalls = hadith.collections
    .filter((file) => file.importedRows !== file.claimedRows)
    .map((file) => `${file.entry.id}: ${file.importedRows} rows bundled, index says ${file.claimedRows}`);
  if (shortfalls.length) {
    console.log('hadith bundles are partial (expected at this stage):');
    for (const line of shortfalls) console.log('  -', line);
  }

  if (drift.length) {
    console.log('checksum drift detected in:', drift.join(', '));
    if (!allowDrift) {
      console.error('refusing to import: a source file changed since the last import. Pass --allow-drift to accept it.');
      process.exitCode = 2;
      return;
    }
  } else {
    console.log(`checksums: no drift across ${surahs.length + hadith.collections.length + tafsir.files.length + azkar.files.length + 1} files`);
  }

  console.log(`translation: ${LICENCES.translation.status} - verses are imported with the text, the API withholds it until cleared`);

  if (dryRun) {
    console.log('dry run: nothing written. Set DATABASE_URL and run without --dry-run to import.');
    return;
  }

  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient();
  try {
    const now = new Date();
    const withheld = [];
    const ayahIds = new Map();
    let skippedHadith = 0;
    for (const file of surahs) {
      const surah = file.data;
      await db.surah.upsert({
        where: { number: surah.number },
        create: {
          id: surah.number,
          number: surah.number,
          nameAr: surah.name,
          nameEn: surah.englishName,
          translationEn: surah.englishNameTranslation,
          revelationType: surah.revelationType,
          ayahCount: surah.numberOfAyahs,
          firstJuz: surah.firstJuz,
          pageStart: surah.ayahs[0].page,
          pageEnd: surah.ayahs[surah.ayahs.length - 1].page,
        },
        update: {},
      });

      for (const ayah of surah.ayahs) {
        const row = await db.ayah.upsert({
          where: { id: ayah.globalNumber },
          create: {
            id: ayah.globalNumber,
            surahId: surah.number,
            numberInSurah: ayah.numberInSurah,
            globalNumber: ayah.globalNumber,
            textUthmani: ayah.text,
            textSimple: ayah.text,
            translation: ayah.translation ?? null,
            juz: ayah.juz,
            hizbQuarter: ayah.hizbQuarter,
            page: ayah.page,
            sajda: ayah.sajda ?? false,
            reviewStatus: 'approved',
          },
          update: { textUthmani: ayah.text, textSimple: ayah.text, translation: ayah.translation ?? null },
        });
        ayahIds.set(`${surah.number}:${ayah.numberInSurah}`, ayah.globalNumber);
        const licence = await db.contentLicense.findFirst({ where: { ayahId: row.id } });
        if (!licence) {
          await db.contentLicense.create({
            data: { ...LICENCES.quranText, contentType: 'QURAN_AYAH', ayahId: row.id, retrievedAt: now, status: 'cleared', verifiedAt: now },
          });
        } else if (licence.status !== 'cleared') {
          // A licence row that exists but is not cleared is a decision someone
          // made about this verse. Import the text, leave it unpublished, and
          // say which verse and why: that is the gate working, not an error to
          // route around, and a bare id list once hid a seeded placeholder row
          // that was quietly withholding Al-Baqarah 1 from every response.
          withheld.push({
            id: row.id,
            ref: `${surah.number}:${ayah.numberInSurah}`,
            status: licence.status,
            source: licence.sourceName,
            terms: licence.termsSummary,
          });
          continue;
        }
        if (!row.publishedAt) await db.ayah.update({ where: { id: row.id }, data: { publishedAt: now } });
      }
    }
    console.log(`surahs: ${surahs.length} imported, ${verses - withheld.length} verses published under a cleared licence`);
    if (withheld.length) {
      console.log(`withheld: ${withheld.length} verse(s) left unpublished because their licence is not cleared:`);
      for (const verse of withheld.slice(0, 12)) {
        console.log(`  ${verse.ref} (id ${verse.id}): licence ${verse.status} from "${verse.source}" - ${verse.terms ?? 'no terms recorded'}`);
      }
      if (withheld.length > 12) console.log(`  ... and ${withheld.length - 12} more`);
    }

    for (const file of hadith.collections) {
      const collection = await db.hadithCollection.upsert({
        where: { slug: file.entry.id },
        create: {
          slug: file.entry.id,
          nameAr: file.entry.nameAr,
          nameEn: file.entry.nameEn,
          hadithCount: file.importedRows,
          reviewStatus: 'pending_review',
        },
        update: { hadithCount: file.importedRows },
      });
      for (const section of file.data.sections) {
        const bookNumber = Number(section.id) || 1;
        const book = await db.hadithBook.upsert({
          where: { collectionId_number: { collectionId: collection.id, number: bookNumber } },
          create: {
            collectionId: collection.id,
            number: bookNumber,
            nameAr: section.nameAr,
            nameEn: section.nameEn,
            hadithCount: section.hadiths.length,
          },
          update: { hadithCount: section.hadiths.length },
        });
        for (const hadith of section.hadiths) {
          const number = Number(hadith.number);
          if (!Number.isFinite(number)) continue;
          const textAr = asText(hadith.textAr);
          if (!textAr) {
            // The column is not nullable and a hadith with no Arabic text is
            // not a hadith. Count it and move on rather than inventing text.
            skippedHadith += 1;
            continue;
          }
          const row = await db.hadith.upsert({
            where: { bookId_numberInBook: { bookId: book.id, numberInBook: number } },
            create: {
              bookId: book.id,
              numberInBook: number,
              textAr,
              textEn: asText(hadith.textEn),
              grade: asText(hadith.grade),
              gradeBy: asText(hadith.gradeBy),
              reviewStatus: 'pending_review',
            },
            update: {},
          });
          const licence = await db.contentLicense.findFirst({ where: { hadithId: row.id } });
          if (!licence) {
            await db.contentLicense.create({
              data: { ...LICENCES.hadith, contentType: 'HADITH', hadithId: row.id, retrievedAt: now },
            });
          }
        }
      }
    }
    console.log(`hadith: ${hadithRows - skippedHadith} rows imported, ${skippedHadith} skipped for having no Arabic text, licence unverified so nothing is published`);

    const tafsirBook = await db.tafsirBook.upsert({
      where: { slug: tafsir.edition.id },
      create: {
        slug: tafsir.edition.id,
        nameAr: tafsir.edition.nameAr,
        nameEn: tafsir.edition.nameEn,
        authorAr: tafsir.edition.authorAr ?? null,
        authorEn: tafsir.edition.authorEn ?? null,
        language: tafsir.edition.language ?? 'ar',
        reviewStatus: 'pending_review',
      },
      update: { nameAr: tafsir.edition.nameAr, nameEn: tafsir.edition.nameEn },
    });

    let tafsirRows = 0;
    let tafsirSkipped = 0;
    for (const file of tafsir.files) {
      for (const entry of file.data) {
        const ayahId = ayahIds.get(`${entry.surah}:${entry.ayah}`);
        if (!ayahId) {
          // A commentary row with no matching ayah would be unattachable text.
          tafsirSkipped += 1;
          continue;
        }
        await db.tafsirEntry.upsert({
          where: { bookId_ayahId: { bookId: tafsirBook.id, ayahId } },
          create: {
            bookId: tafsirBook.id,
            ayahId,
            text: entry.text,
            sourceRef: `${tafsir.edition.id}#${entry.surah}:${entry.ayah}`,
            reviewStatus: 'pending_review',
          },
          update: {},
        });
        tafsirRows += 1;
      }
    }

    // One licence row per entry, created in one batch: 6,236 rows one at a time
    // is slow, and the rows that already have a licence keep whatever decision
    // a reviewer made about them.
    const licensed = new Set(
      (
        await db.contentLicense.findMany({
          where: { tafsirEntryId: { not: null } },
          select: { tafsirEntryId: true },
        })
      ).map((row) => row.tafsirEntryId),
    );
    const entries = await db.tafsirEntry.findMany({
      where: { bookId: tafsirBook.id },
      select: { id: true },
    });
    const unlicensed = entries.filter((row) => !licensed.has(row.id));
    if (unlicensed.length) {
      await db.contentLicense.createMany({
        data: unlicensed.map((row) => ({
          ...LICENCES.tafsir,
          contentType: 'TAFSIR_ENTRY',
          tafsirEntryId: row.id,
          retrievedAt: now,
        })),
      });
    }
    console.log(`tafsir: ${tafsirRows} entries imported, ${tafsirSkipped} skipped, ${unlicensed.length} licence rows created, licence ${LICENCES.tafsir.status} so nothing is published`);

    let azkarRows = 0;
    for (const [position, file] of azkar.files.entries()) {
      const category = await db.azkarCategory.upsert({
        where: { slug: file.category.slug },
        create: {
          slug: file.category.slug,
          nameAr: file.category.nameAr,
          nameEn: file.category.nameEn,
          sortOrder: position,
        },
        update: { nameAr: file.category.nameAr, nameEn: file.category.nameEn, sortOrder: position },
      });
      for (const entry of file.data) {
        // There is no natural key: the same dhikr can sit in two categories, so
        // the pair (category, text) is what identifies a row here.
        let row = await db.zikr.findFirst({
          where: { categoryId: category.id, textAr: entry.textAr },
        });
        if (!row) {
          row = await db.zikr.create({
            data: {
              categoryId: category.id,
              textAr: entry.textAr,
              repeatCount: entry.repeatCount ?? 1,
              source: entry.sourceRef ?? null,
              reviewStatus: 'pending_review',
            },
          });
        }
        const licence = await db.contentLicense.findFirst({ where: { zikrId: row.id } });
        if (!licence) {
          await db.contentLicense.create({
            data: { ...LICENCES.azkar, contentType: 'ZIKR', zikrId: row.id, retrievedAt: now },
          });
        }
        azkarRows += 1;
      }
    }
    console.log(`azkar: ${azkarRows} adhkar imported across ${azkar.files.length} categories, licence ${LICENCES.azkar.status} so nothing is published`);

    for (const category of images.data.categories ?? []) {
      const slug = category.id ?? category.slug;
      await db.mediaCategory.upsert({
        where: { slug },
        create: {
          slug,
          nameAr: category.nameAr ?? category.name ?? slug,
          nameEn: category.nameEn ?? category.name ?? slug,
          sortOrder: category.sortOrder ?? 0,
        },
        update: {},
      });
    }
    let publishedImages = 0;
    for (const image of images.data.images) {
      const category = await db.mediaCategory.findUnique({ where: { slug: image.category } });
      if (!category) continue;
      const row = await db.media.findFirst({ where: { url: image.src } }) ?? await db.media.create({
        data: {
          categoryId: category.id,
          titleEn: image.title,
          url: image.src,
          thumbUrl: image.thumb,
          width: image.width,
          height: image.height,
          credit: image.credit,
          license: image.license,
          licenseUrl: image.licenseUrl,
          sourceUrl: image.sourceUrl,
          reviewStatus: 'approved',
        },
      });
      const licence = await db.contentLicense.findFirst({ where: { mediaId: row.id } });
      if (!licence) {
        await db.contentLicense.create({
          data: {
            ...LICENCES.media,
            contentType: 'MEDIA',
            licenseName: image.license,
            licenseUrl: image.licenseUrl,
            rightsHolder: image.credit,
            termsSummary: `Credit "${image.credit}" under ${image.license}; source ${image.sourceUrl}`,
            mediaId: row.id,
            retrievedAt: now,
            status: 'cleared',
            verifiedAt: now,
          },
        });
        await db.media.update({ where: { id: row.id }, data: { publishedAt: now } });
        publishedImages += 1;
      }
    }
    console.log(`images: ${images.data.images.length} imported, ${publishedImages} newly published with per-file credit`);

    for (const [index, reciter] of RECITERS.entries()) {
      await db.reciter.upsert({
        where: { slug: reciter.slug },
        create: { ...reciter, sortOrder: index, isActive: true },
        update: {},
      });
    }
    console.log(`reciters: ${RECITERS.length} imported, no audio published (licence unverified)`);

    await db.setting.upsert({
      where: { key: 'licence:translation' },
      create: { key: 'licence:translation', value: { status: LICENCES.translation.status, source: LICENCES.translation.sourceName } },
      update: { value: { status: LICENCES.translation.status, source: LICENCES.translation.sourceName } },
    });
    for (const [relative, hash] of Object.entries(next)) {
      await db.setting.upsert({
        where: { key: `checksum:${relative}` },
        create: { key: `checksum:${relative}`, value: { sha256: hash } },
        update: { value: { sha256: hash } },
      });
    }

    writeFileSync(STATE_FILE, JSON.stringify({ checksums: next, importedAt: new Date().toISOString() }, null, 1));
    console.log('import complete');
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
