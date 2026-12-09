import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { badRequest, handler, notFound } from '../lib/errors.js';
import { normalise, uthmaniVariant } from '../lib/arabic.js';
import { clearedOnly } from '../lib/license.js';

const router = Router();

/**
 * The English translation ships in the same row as the Arabic text, but its
 * publisher licence is separate and still unverified. Until a cleared licence
 * exists for it, the API leaves it out instead of quietly redistributing it.
 */
function presentAyah(ayah, ctx) {
  if (ctx?.config?.translationPublished) return ayah;
  const { translation, ...rest } = ayah;
  return rest;
}

/**
 * Public content reads. Every one filters on clearedOnly(), so an unlicensed or
 * unpublished row cannot reach a visitor even if a service layer is bypassed.
 */
router.get('/quran/surahs', handler(async (req, res) => {
  const surahs = await req.ctx.db.surah.findMany({ orderBy: { number: 'asc' } });
  res.json({ count: surahs.length, surahs });
}));

router.get('/quran/surahs/:number', handler(async (req, res) => {
  const number = Number(req.params.number);
  const surah = await req.ctx.db.surah.findUnique({
    where: { number },
    include: { ayahs: { where: clearedOnly(), orderBy: { numberInSurah: 'asc' } } },
  });
  if (!surah) throw notFound('No surah with that number');
  const published = surah.ayahs.length;
  res.json({
    ...surah,
    ayahs: surah.ayahs.map((ayah) => presentAyah(ayah, req.ctx)),
    publishedAyahs: published,
    complete: published === surah.ayahCount,
  });
}));

router.get('/quran/ayahs/:id', handler(async (req, res) => {
  const id = Number(req.params.id);
  const ayah = await req.ctx.db.ayah.findFirst({
    where: { id, ...clearedOnly() },
    include: { surah: { select: { number: true, nameAr: true, nameEn: true } } },
  });
  if (!ayah) throw notFound('No published verse with that id');
  res.json(presentAyah(ayah, req.ctx));
}));

router.get('/hadith/collections', handler(async (req, res) => {
  const rows = await req.ctx.db.hadithCollection.findMany({ orderBy: { slug: 'asc' } });
  res.json({ count: rows.length, collections: rows });
}));

router.get('/hadith/collections/:slug', handler(async (req, res) => {
  const collection = await req.ctx.db.hadithCollection.findUnique({
    where: { slug: req.params.slug },
    include: {
      books: {
        orderBy: { number: 'asc' },
        include: { hadiths: { where: clearedOnly(), orderBy: { numberInBook: 'asc' }, take: 200 } },
      },
    },
  });
  if (!collection) throw notFound('No such collection');
  res.json(collection);
}));

router.get('/gallery/images', handler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page ?? 1));
  const take = 24;
  const where = clearedOnly();
  const [total, images] = await Promise.all([
    req.ctx.db.media.count({ where }),
    req.ctx.db.media.findMany({ where, orderBy: { id: 'asc' }, skip: (page - 1) * take, take }),
  ]);
  res.json({ page, total, images });
}));

router.get('/audio/reciters', handler(async (req, res) => {
  const reciters = await req.ctx.db.reciter.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: { audio: { where: clearedOnly(), select: { surahId: true, url: true } } },
  });
  res.json({ count: reciters.length, reciters });
}));

router.get('/tafsir/books', handler(async (req, res) => {
  const books = await req.ctx.db.tafsirBook.findMany({
    orderBy: { slug: 'asc' },
    include: { _count: { select: { entries: true } } },
  });
  // The count is what a reader can actually open, not what is in the table.
  const published = await req.ctx.db.tafsirEntry.groupBy({
    by: ['bookId'],
    where: clearedOnly(),
    _count: { _all: true },
  });
  const publishedByBook = new Map(published.map((row) => [row.bookId, row._count._all]));
  res.json({
    count: books.length,
    books: books.map((book) => ({
      ...book,
      entries: undefined,
      totalEntries: book._count.entries,
      publishedEntries: publishedByBook.get(book.id) ?? 0,
      _count: undefined,
    })),
  });
}));

router.get('/tafsir/:slug/:surah', handler(async (req, res) => {
  const surahNumber = Number(req.params.surah);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw badRequest('Surah must be a number from 1 to 114');
  }
  const book = await req.ctx.db.tafsirBook.findUnique({ where: { slug: req.params.slug } });
  if (!book) throw notFound('No tafsir with that slug');

  const entries = await req.ctx.db.tafsirEntry.findMany({
    where: { bookId: book.id, ayah: { surahId: surahNumber }, ...clearedOnly() },
    orderBy: { ayah: { numberInSurah: 'asc' } },
    select: {
      ayahId: true,
      text: true,
      sourceRef: true,
      ayah: { select: { numberInSurah: true } },
    },
  });

  // Whether the edition has anything published at all, so the reader can tell
  // "this surah has no commentary" apart from "this tafsir is not published".
  const publishedEntries = await req.ctx.db.tafsirEntry.count({
    where: { bookId: book.id, ...clearedOnly() },
  });

  res.json({
    book: {
      slug: book.slug,
      nameAr: book.nameAr,
      nameEn: book.nameEn,
      authorAr: book.authorAr,
      authorEn: book.authorEn,
    },
    surah: surahNumber,
    count: entries.length,
    publishedEntries,
    entries: entries.map((entry) => ({
      ayahId: entry.ayahId,
      ayahNumber: entry.ayah.numberInSurah,
      text: entry.text,
      sourceRef: entry.sourceRef,
    })),
  });
}));

/**
 * Azkar categories. Each category carries how many of its adhkar a reader can
 * actually open, which is the number the gate allows, not the table count.
 */
router.get('/azkar/categories', handler(async (req, res) => {
  const categories = await req.ctx.db.azkarCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  const published = await req.ctx.db.zikr.groupBy({
    by: ['categoryId'],
    where: clearedOnly(),
    _count: { _all: true },
  });
  const byCategory = new Map(published.map((row) => [row.categoryId, row._count._all]));
  res.json({
    count: categories.length,
    categories: categories.map((category) => ({
      slug: category.slug,
      nameAr: category.nameAr,
      nameEn: category.nameEn,
      sortOrder: category.sortOrder,
      publishedZikrs: byCategory.get(category.id) ?? 0,
    })),
  });
}));

router.get('/azkar/:slug', handler(async (req, res) => {
  const category = await req.ctx.db.azkarCategory.findUnique({ where: { slug: req.params.slug } });
  if (!category) throw notFound('No azkar category with that slug');

  const zikrs = await req.ctx.db.zikr.findMany({
    where: { categoryId: category.id, ...clearedOnly() },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      textAr: true,
      translationEn: true,
      repeatCount: true,
      source: true,
      virtue: true,
    },
  });

  res.json({
    category: { slug: category.slug, nameAr: category.nameAr, nameEn: category.nameEn },
    count: zikrs.length,
    zikrs,
  });
}));

/**
 * Search. The tsvector is built from the same normaliser (migration 0003), so the
 * query is normalised the same way before parsing, and the gate applies:
 * unpublished or unlicensed verses are never returned.
 */
router.get('/quran/search', handler(async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  if (normalise(query).length < 2) throw badRequest('Search needs at least two characters');
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
  // The Uthmani spelling of a word can differ from what a reader types, so the
  // second form is tried too (see uthmaniVariant).
  const variant = uthmaniVariant(normalise(query));
  const rows = await req.ctx.db.$queryRaw`
    SELECT a.id,
           a.surah_id AS "surahId",
           a.number_in_surah AS "numberInSurah",
           a.text_uthmani AS "textUthmani",
           s.name_ar AS "surahNameAr",
           s.name_en AS "surahNameEn",
           ts_rank_cd(a.search_vector, websearch_to_tsquery('simple', ${normalise(query)})) AS rank
      FROM ayahs a
      JOIN surahs s ON s.id = a.surah_id
     WHERE a.published_at IS NOT NULL
       AND (
         a.search_vector @@ websearch_to_tsquery('simple', ${normalise(query)})
         ${variant ? Prisma.sql`OR a.search_vector @@ websearch_to_tsquery('simple', ${variant})` : Prisma.sql``}
       )
       AND EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.ayah_id = a.id AND cl.status = 'cleared')
     ORDER BY rank DESC, a.surah_id, a.number_in_surah
     LIMIT ${limit}`;
  res.json({ query, normalised: normalise(query), count: rows.length, results: rows });
}));

router.get('/hadith/search', handler(async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  if (normalise(query).length < 2) throw badRequest('Search needs at least two characters');
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
  const rows = await req.ctx.db.$queryRaw`
    SELECT h.id,
           h.number_in_book AS "numberInBook",
           h.text_ar AS "textAr",
           h.text_en AS "textEn",
           c.slug AS "collectionSlug",
           c.name_ar AS "collectionNameAr",
           c.name_en AS "collectionNameEn",
           b.name_ar AS "bookNameAr",
           b.name_en AS "bookNameEn",
           ts_rank_cd(h.search_vector, websearch_to_tsquery('simple', ${normalise(query)})) AS rank
      FROM hadiths h
      JOIN hadith_books b ON b.id = h.book_id
      JOIN hadith_collections c ON c.id = b.collection_id
     WHERE h.published_at IS NOT NULL
       AND h.search_vector @@ websearch_to_tsquery('simple', ${normalise(query)})
       AND EXISTS (SELECT 1 FROM content_licenses cl WHERE cl.hadith_id = h.id AND cl.status = 'cleared')
     ORDER BY rank DESC, c.slug, h.number_in_book
     LIMIT ${limit}`;
  res.json({ query, normalised: normalise(query), count: rows.length, results: rows });
}));

export default router;
