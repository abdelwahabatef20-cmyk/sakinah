/**
 * One search box over everything a reader can actually read.
 *
 * FR-12 asks for search across the platform; the honest version of that has to
 * respect the licence gate at the same time, or search becomes a way to read
 * text the site itself withholds. So every group here filters on a published
 * row *and* a cleared licence, exactly like the readers do.
 *
 * Each group also reports whether that collection has anything published at
 * all. A reader who finds nothing must be able to tell "your words are not in
 * it" from "this section is not published yet", which are very different
 * answers.
 */
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { badRequest, handler } from '../lib/errors.js';
import { normalise, uthmaniVariant } from '../lib/arabic.js';

const router = Router();

const GROUP_LIMIT = 8;

// Constants, never user input: these are spliced in with Prisma.raw because a
// licence check has to sit inside the same statement as the search.
const CLEARED = {
  ayah: Prisma.raw("EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.ayah_id = a.id AND cl.status = 'cleared')"),
  hadith: Prisma.raw("EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.hadith_id = h.id AND cl.status = 'cleared')"),
  tafsir: Prisma.raw("EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.tafsir_entry_id = t.id AND cl.status = 'cleared')"),
  zikr: Prisma.raw("EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.zikr_id = z.id AND cl.status = 'cleared')"),
};

router.get('/search', handler(async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  const term = normalise(query);
  if (term.length < 2) throw badRequest('Search needs at least two characters');
  const variant = uthmaniVariant(term);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit ?? GROUP_LIMIT)));
  const db = req.ctx.db;
  const like = `%${query}%`;

  const [quran, hadith, tafsir, azkar, availability] = await Promise.all([
    db.$queryRaw(Prisma.sql`
      SELECT a.id,
             a.surah_id AS "surahId",
             a.number_in_surah AS "numberInSurah",
             a.text_uthmani AS "textUthmani",
             s.name_ar AS "surahNameAr",
             s.name_en AS "surahNameEn",
             ts_rank_cd(a.search_vector, websearch_to_tsquery('simple', ${term})) AS rank
        FROM ayahs a
        JOIN surahs s ON s.id = a.surah_id
       WHERE a.published_at IS NOT NULL
         AND (
           a.search_vector @@ websearch_to_tsquery('simple', ${term})
           ${variant ? Prisma.sql`OR a.search_vector @@ websearch_to_tsquery('simple', ${variant})` : Prisma.sql``}
         )
         AND ${CLEARED.ayah}
       ORDER BY rank DESC, a.surah_id, a.number_in_surah
       LIMIT ${limit}`),
    db.$queryRaw(Prisma.sql`
      SELECT h.id,
             h.number_in_book AS "numberInBook",
             h.text_ar AS "textAr",
             c.slug AS "collectionSlug",
             c.name_ar AS "collectionNameAr",
             c.name_en AS "collectionNameEn",
             b.name_ar AS "bookNameAr",
             b.name_en AS "bookNameEn",
             ts_rank_cd(h.search_vector, websearch_to_tsquery('simple', ${term})) AS rank
        FROM hadiths h
        JOIN hadith_books b ON b.id = h.book_id
        JOIN hadith_collections c ON c.id = b.collection_id
       WHERE h.published_at IS NOT NULL
         AND h.search_vector @@ websearch_to_tsquery('simple', ${term})
         AND ${CLEARED.hadith}
       ORDER BY rank DESC, c.slug, h.number_in_book
       LIMIT ${limit}`),
    db.$queryRaw(Prisma.sql`
      SELECT t.id, t.ayah_id AS "ayahId", t.text,
             b.slug AS "bookSlug", b.name_ar AS "bookNameAr", b.name_en AS "bookNameEn"
        FROM tafsir_entries t
        JOIN tafsir_books b ON b.id = t.book_id
       WHERE t.published_at IS NOT NULL
         AND t.text ILIKE ${like}
         AND ${CLEARED.tafsir}
       ORDER BY t.ayah_id
       LIMIT ${limit}`),
    db.$queryRaw(Prisma.sql`
      SELECT z.id, z.text_ar AS "textAr",
             c.slug AS "categorySlug", c.name_ar AS "categoryNameAr", c.name_en AS "categoryNameEn"
        FROM zikrs z
        JOIN azkar_categories c ON c.id = z.category_id
       WHERE z.published_at IS NOT NULL
         AND z.text_ar ILIKE ${like}
         AND ${CLEARED.zikr}
       ORDER BY c.sort_order, z.id
       LIMIT ${limit}`),
    db.$queryRaw(Prisma.sql`
      SELECT
        EXISTS (SELECT 1 FROM ayahs a WHERE a.published_at IS NOT NULL AND ${CLEARED.ayah}) AS "quran",
        EXISTS (SELECT 1 FROM hadiths h WHERE h.published_at IS NOT NULL AND ${CLEARED.hadith}) AS "hadith",
        EXISTS (SELECT 1 FROM tafsir_entries t WHERE t.published_at IS NOT NULL AND ${CLEARED.tafsir}) AS "tafsir",
        EXISTS (SELECT 1 FROM zikrs z WHERE z.published_at IS NOT NULL AND ${CLEARED.zikr}) AS "azkar"`),
  ]);

  const seen = availability[0] ?? {};
  const groups = [
    {
      key: 'quran',
      available: Boolean(seen.quran),
      results: quran.map((row) => ({
        id: row.id,
        title: `سورة ${row.surahNameAr} · ${row.numberInSurah}`,
        titleEn: `${row.surahNameEn} · verse ${row.numberInSurah}`,
        text: row.textUthmani,
        link: `/quran/${row.surahId}`,
      })),
    },
    {
      key: 'hadith',
      available: Boolean(seen.hadith),
      results: hadith.map((row) => ({
        id: row.id,
        title: `${row.bookNameAr} · ${row.numberInBook}`,
        titleEn: `${row.bookNameEn} · ${row.numberInBook}`,
        text: row.textAr,
        link: `/hadith/${row.collectionSlug}`,
      })),
    },
    {
      key: 'tafsir',
      available: Boolean(seen.tafsir),
      results: tafsir.map((row) => ({
        id: row.id,
        title: `${row.bookNameAr} · الآية ${row.ayahId}`,
        titleEn: `${row.bookNameEn} · verse ${row.ayahId}`,
        text: row.text,
        link: `/tafsir/${row.bookSlug}`,
      })),
    },
    {
      key: 'azkar',
      available: Boolean(seen.azkar),
      results: azkar.map((row) => ({
        id: row.id,
        title: row.categoryNameAr,
        titleEn: row.categoryNameEn,
        text: row.textAr,
        link: `/azkar/${row.categorySlug}`,
      })),
    },
  ];

  res.json({
    query,
    total: groups.reduce((sum, group) => sum + group.results.length, 0),
    groups,
  });
}));

export default router;
