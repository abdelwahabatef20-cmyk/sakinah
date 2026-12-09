/**
 * Authoring: content typed into the dashboard rather than imported.
 *
 * Three rules hold here, and they are the reason this file exists at all:
 *
 *  - a row created here starts as a draft and is never published by this file;
 *  - it gets its own licence row in `unverified`, built from the source the
 *    author names, so a hand-typed row faces exactly the same gate as an
 *    imported one;
 *  - publishing goes through POST /admin/content/:type/:id/publish, which
 *    refuses unless a cleared licence exists. Nothing in this file can put a
 *    row in front of a reader.
 *
 * Every write records who did it (createdById / updatedById) and appends an
 * audit row, so "who typed this, and when" is answerable for every row.
 */
import { Router } from 'express';
import { z } from 'zod';

import { badRequest, conflict, handler, notFound } from '../lib/errors.js';
import { authenticate, requirePermission } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import { paging } from '../lib/paging.js';

const router = Router();
router.use('/admin', authenticate);

const text = (max) => z.string().trim().min(1).max(max);
const optionalText = (max) => z.string().trim().max(max).optional().nullable();
const optionalUrl = z
  .union([z.string().trim().url().max(500), z.literal('')])
  .optional()
  .nullable();

/** Where the text came from. A licence row is built from these on create. */
const source = {
  sourceName: z.string().trim().min(3).max(200),
  sourceUrl: optionalUrl,
  termsNote: optionalText(2000),
};

const TYPES = {
  hadith: {
    label: 'hadith',
    model: 'hadith',
    licenceColumn: 'hadithId',
    contentType: 'HADITH',
    textField: 'textAr',
    include: { book: { select: { nameAr: true, nameEn: true } } },
    parentLabel: (row) => ({ ar: row.book?.nameAr ?? null, en: row.book?.nameEn ?? null }),
    position: (row) => row.numberInBook,
    create: z
      .object({
        bookId: text(40),
        numberInBook: z.coerce.number().int().positive(),
        textAr: text(20000),
        textEn: optionalText(20000),
        narrator: optionalText(300),
        grade: optionalText(120),
        gradeBy: optionalText(200),
        reference: optionalText(300),
      })
      .extend(source),
    update: z.object({
      textAr: text(20000).optional(),
      textEn: optionalText(20000),
      narrator: optionalText(300),
      grade: optionalText(120),
      gradeBy: optionalText(200),
      reference: optionalText(300),
      reviewStatus: z.enum(['draft', 'pending_review']).optional(),
    }),
  },

  tafsir: {
    label: 'tafsir',
    model: 'tafsirEntry',
    licenceColumn: 'tafsirEntryId',
    contentType: 'TAFSIR_ENTRY',
    textField: 'text',
    include: { book: { select: { nameAr: true, nameEn: true, slug: true } } },
    parentLabel: (row) => ({ ar: row.book?.nameAr ?? null, en: row.book?.nameEn ?? null }),
    position: (row) => row.ayahId,
    create: z
      .object({
        bookId: text(40),
        ayahId: z.coerce.number().int().positive(),
        text: text(40000),
        sourceRef: optionalText(300),
      })
      .extend(source),
    update: z.object({
      text: text(40000).optional(),
      sourceRef: optionalText(300),
      reviewStatus: z.enum(['draft', 'pending_review']).optional(),
    }),
  },

  zikr: {
    label: 'zikr',
    model: 'zikr',
    licenceColumn: 'zikrId',
    contentType: 'ZIKR',
    textField: 'textAr',
    include: { category: { select: { slug: true, nameAr: true, nameEn: true } } },
    parentLabel: (row) => ({ ar: row.category?.nameAr ?? null, en: row.category?.nameEn ?? null }),
    position: () => null,
    create: z
      .object({
        categoryId: text(40),
        textAr: text(20000),
        translationEn: optionalText(20000),
        repeatCount: z.coerce.number().int().min(1).max(1000).optional(),
        source: optionalText(300),
        virtue: optionalText(2000),
      })
      .extend(source),
    update: z.object({
      textAr: text(20000).optional(),
      translationEn: optionalText(20000),
      repeatCount: z.coerce.number().int().min(1).max(1000).optional(),
      source: optionalText(300),
      virtue: optionalText(2000),
      reviewStatus: z.enum(['draft', 'pending_review']).optional(),
    }),
  },
};

function typeOrFail(name) {
  const type = TYPES[name];
  if (!type) throw badRequest(`Unknown content type: ${name}. Use hadith, tafsir or zikr.`);
  return type;
}

/**
 * What a row can be attached to: the books and the azkar sections.
 *
 * The dashboard needs the ids, which the public reads do not expose, and it
 * needs them before a form can be filled in.
 */
router.get('/admin/authoring/options', requirePermission('content:publish'), handler(async (req, res) => {
  const [hadithBooks, tafsirBooks, zikrCategories] = await Promise.all([
    req.ctx.db.hadithBook.findMany({
      orderBy: [{ collection: { slug: 'asc' } }, { number: 'asc' }],
      select: {
        id: true,
        number: true,
        nameAr: true,
        nameEn: true,
        collection: { select: { nameAr: true, nameEn: true } },
      },
    }),
    req.ctx.db.tafsirBook.findMany({
      orderBy: { slug: 'asc' },
      select: { id: true, slug: true, nameAr: true, nameEn: true, language: true },
    }),
    req.ctx.db.azkarCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      select: { id: true, slug: true, nameAr: true, nameEn: true },
    }),
  ]);
  res.json({ hadithBooks, tafsirBooks, zikrCategories });
}));

/** Drafts first, then everything already reviewed, newest first. */
router.get('/admin/authoring/:type', requirePermission('content:publish'), handler(async (req, res) => {
  const type = typeOrFail(req.params.type);
  const pager = paging(req.query, 20);

  // Only rows somebody typed here: imported content has its own review path on
  // the licences screen, and mixing 3,000 imported rows into this list would
  // bury the draft the author just wrote.
  const where = { createdById: { not: null } };

  const [rows, total] = await Promise.all([
    req.ctx.db[type.model].findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pager.skip,
      take: pager.take,
      include: {
        ...type.include,
        createdBy: { select: { id: true, fullName: true } },
        updatedBy: { select: { id: true, fullName: true } },
        licenses: { select: { id: true, status: true, sourceName: true } },
      },
    }),
    req.ctx.db[type.model].count({ where }),
  ]);

  res.json({
    page: pager.page,
    pageSize: pager.pageSize,
    total,
    rows: rows.map((row) => ({
      id: row.id,
      label: String(row[type.textField] ?? '').slice(0, 120),
      reviewStatus: row.reviewStatus,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      createdBy: row.createdBy,
      updatedBy: row.updatedBy,
      licenceStatus: row.licenses?.[0]?.status ?? null,
      parent: type.parentLabel(row),
      position: type.position(row),
      sourceName: row.licenses?.[0]?.sourceName ?? null,
      // The fields the edit form needs back.
      fields: Object.fromEntries(
        Object.keys(type.update.shape)
          .filter((key) => key in row)
          .map((key) => [key, row[key]]),
      ),
    })),
  });
}));

router.post('/admin/authoring/:type', requirePermission('content:publish'), handler(async (req, res) => {
  const type = typeOrFail(req.params.type);
  const body = type.create.parse(req.body);
  const { sourceName, sourceUrl, termsNote, ...fields } = body;

  const row = await req.ctx.db[type.model].create({
    data: {
      ...fields,
      // A row typed in the dashboard starts as a draft. Publication is a
      // separate, gated step.
      reviewStatus: 'draft',
      createdById: req.user.id,
    },
  });

  await req.ctx.db.contentLicense.create({
    data: {
      contentType: type.contentType,
      [type.licenceColumn]: row.id,
      sourceName,
      sourceUrl: sourceUrl || null,
      licenseName: 'Hand-entered in the dashboard',
      termsSummary:
        termsNote ||
        'No terms recorded yet. A reviewer must establish where this text came from before it can be published.',
      status: 'unverified',
      retrievedAt: new Date(),
    },
  });

  await writeAudit(req.ctx.db, {
    actorId: req.user.id,
    action: `${type.label}.create`,
    entity: type.label,
    entityId: row.id,
    after: { reviewStatus: 'draft', sourceName },
    ip: req.ip,
  });

  res.status(201).json({ id: row.id, reviewStatus: 'draft', licenceStatus: 'unverified' });
}));

router.patch('/admin/authoring/:type/:id', requirePermission('content:publish'), handler(async (req, res) => {
  const type = typeOrFail(req.params.type);
  const body = type.update.parse(req.body);

  const existing = await req.ctx.db[type.model].findUnique({ where: { id: req.params.id } });
  if (!existing) throw notFound('No such row');

  // A published row is live content: editing it is a review action, not a
  // draft edit, so the status cannot be pushed backwards from here.
  if (existing.publishedAt && body.reviewStatus && body.reviewStatus !== existing.reviewStatus) {
    throw conflict('A published row keeps its status; unpublish it first');
  }

  const changed = {};
  const before = {};
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined) continue;
    if (existing[key] === value) continue;
    before[key] = existing[key];
    changed[key] = value;
  }
  if (!Object.keys(changed).length) {
    res.json({ id: existing.id, changed: 0 });
    return;
  }

  const row = await req.ctx.db[type.model].update({
    where: { id: existing.id },
    data: { ...changed, updatedById: req.user.id },
  });

  await writeAudit(req.ctx.db, {
    actorId: req.user.id,
    action: `${type.label}.update`,
    entity: type.label,
    entityId: row.id,
    before,
    after: changed,
    ip: req.ip,
  });

  res.json({ id: row.id, changed: Object.keys(changed).length });
}));

export default router;
