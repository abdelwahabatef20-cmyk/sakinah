import { randomUUID } from 'node:crypto';

import { Router } from 'express';
import { z } from 'zod';
import { badRequest, handler, notFound } from '../lib/errors.js';
import { authenticate, requirePermission } from '../lib/session.js';
import { assertPublishable, canTransition, LICENSE_STATUSES } from '../lib/license.js';
import { groupLicenceSources, planSourceDecision, sourceKey } from '../lib/licenceSources.js';
import { writeAudit } from '../lib/audit.js';
import { pageMeta, paging } from '../lib/paging.js';

const router = Router();
router.use('/admin', authenticate);

/** Content type -> Prisma model and the licence column that points at it. */
const CONTENT = {
  ayah: { model: 'ayah', column: 'ayahId', permission: 'content:publish' },
  hadith: { model: 'hadith', column: 'hadithId', permission: 'content:publish' },
  tafsir: { model: 'tafsirEntry', column: 'tafsirEntryId', permission: 'content:publish' },
  media: { model: 'media', column: 'mediaId', permission: 'content:publish' },
  recitation: { model: 'recitationAudio', column: 'recitationId', permission: 'content:publish' },
  zikr: { model: 'zikr', column: 'zikrId', permission: 'content:publish' },
};

/** A status filter from the query string, or null when it is not one we know. */
const statusQuery = (value) => (LICENSE_STATUSES.includes(String(value)) ? String(value) : null);

const licensePatch = z.object({  status: z.enum(LICENSE_STATUSES),
  termsSummary: z.string().trim().max(4000).optional(),
  permissionRef: z.string().trim().max(500).optional(),
  licenseName: z.string().trim().max(200).optional(),
  licenseUrl: z.string().url().max(500).optional(),
});

router.get('/admin/stats', requirePermission('stats:read'), handler(async (req, res) => {
  const { db } = req.ctx;
  const [users, unverifiedLicenses, clearedLicenses, pendingSubmissions, activeCompetitions] = await Promise.all([
    db.user.count({ where: { deletedAt: null } }),
    db.contentLicense.count({ where: { status: 'unverified' } }),
    db.contentLicense.count({ where: { status: 'cleared' } }),
    db.submission.count({ where: { status: 'pending' } }),
    db.competition.count({ where: { status: { in: ['published', 'running'] } } }),
  ]);
  res.json({ users, unverifiedLicenses, clearedLicenses, pendingSubmissions, activeCompetitions });
}));

router.get('/admin/content-review', requirePermission('content:review'), handler(async (req, res) => {
  const { db } = req.ctx;
  const where = { status: { in: ['unverified', 'rejected'] } };
  const pager = paging(req.query);
  const [rows, total] = await Promise.all([
    db.contentLicense.findMany({ where, orderBy: { createdAt: 'asc' }, skip: pager.skip, take: pager.take }),
    db.contentLicense.count({ where }),
  ]);
  res.json({ count: rows.length, ...pageMeta(total, pager), queue: rows });
}));

router.get('/admin/licenses', requirePermission('licence:read'), handler(async (req, res) => {
  const { db } = req.ctx;
  const status = statusQuery(req.query.status);
  const where = status ? { status } : {};
  const pager = paging(req.query);
  const [rows, total] = await Promise.all([
    db.contentLicense.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      skip: pager.skip,
      take: pager.take,
    }),
    db.contentLicense.count({ where }),
  ]);
  res.json({ count: rows.length, ...pageMeta(total, pager), licenses: rows });
}));

router.patch('/admin/licenses/:id', requirePermission('licence:verify'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = licensePatch.parse(req.body);
  const existing = await db.contentLicense.findUnique({ where: { id: req.params.id } });
  if (!existing) throw notFound('No such licence row');
  if (!canTransition(existing.status, body.status)) {
    throw badRequest(`A licence cannot go from ${existing.status} to ${body.status}`);
  }
  if (body.status === 'cleared' && !body.permissionRef && !existing.permissionRef && !existing.licenseUrl) {
    throw badRequest('Clearing a licence needs the terms: licenseUrl or permissionRef');
  }
  const row = await db.contentLicense.update({
    where: { id: existing.id },
    data: {
      ...body,
      verifiedById: req.user.id,
      verifiedAt: new Date(),
    },
  });
  await writeAudit(db, {
    actorId: req.user.id, action: 'license.transition', entity: 'content_license',
    entityId: row.id, before: { status: existing.status }, after: { status: row.status }, ip: req.ip,
  });
  res.json(row);
}));

const bulkLicensePatch = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
  status: z.enum(['cleared', 'rejected']),
  permissionRef: z.string().trim().max(500).optional(),
  licenseUrl: z.string().trim().url().max(500).optional(),
  termsSummary: z.string().trim().max(4000).optional(),
});

/**
 * One decision across many licence rows.
 *
 * Every row passes the same rules as a single transition: the target status must
 * be reachable from where the row stands, and clearing needs terms either on the
 * row or in this request. A row that cannot move is reported back by id with the
 * reason, so the reviewer sees what the batch did and what it left alone.
 */
router.post('/admin/licenses/bulk', requirePermission('licence:verify'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = bulkLicensePatch.parse(req.body);
  const ids = [...new Set(body.ids)];
  const rows = await db.contentLicense.findMany({ where: { id: { in: ids } } });
  const byId = new Map(rows.map((row) => [row.id, row]));

  const apply = [];
  const skipped = [];
  for (const id of ids) {
    const existing = byId.get(id);
    if (!existing) {
      skipped.push({ id, reason: 'not_found' });
      continue;
    }
    if (!canTransition(existing.status, body.status)) {
      skipped.push({ id, reason: 'transition', from: existing.status, to: body.status });
      continue;
    }
    const hasTerms = Boolean(
      body.permissionRef || body.licenseUrl || existing.permissionRef || existing.licenseUrl,
    );
    if (body.status === 'cleared' && !hasTerms) {
      skipped.push({ id, reason: 'no_terms', from: existing.status, to: body.status });
      continue;
    }
    apply.push(existing);
  }

  const batch = randomUUID();
  const now = new Date();
  const updated = apply.length
    ? await db.$transaction(apply.map((existing) => db.contentLicense.update({
      where: { id: existing.id },
      data: {
        status: body.status,
        ...(body.permissionRef ? { permissionRef: body.permissionRef } : {}),
        ...(body.licenseUrl ? { licenseUrl: body.licenseUrl } : {}),
        ...(body.termsSummary ? { termsSummary: body.termsSummary } : {}),
        verifiedById: req.user.id,
        verifiedAt: now,
      },
    })))
    : [];

  // One audit row per licence, not one per batch: the trail has to answer
  // "who cleared this row, when, under which evidence" for each item.
  for (let index = 0; index < apply.length; index += 1) {
    await writeAudit(db, {
      actorId: req.user.id,
      action: 'license.transition',
      entity: 'content_license',
      entityId: apply[index].id,
      before: { status: apply[index].status },
      after: { status: updated[index].status, via: 'bulk', batch },
      ip: req.ip,
    });
  }

  res.json({
    batch,
    requested: ids.length,
    changed: updated.length,
    changedIds: updated.map((row) => row.id),
    skipped,
  });
}));

/**
 * One card per source, not one row per licence.
 *
 * 3,447 unverified rows sound like 3,447 decisions. They are not: they come from
 * a handful of editions with the same terms, so the screen has to show the
 * decision that is actually waiting. Labels (hadith collections, surahs) come
 * from two grouped queries rather than one per row.
 */
router.get('/admin/licenses/sources', requirePermission('licence:read'), handler(async (req, res) => {
  const { db } = req.ctx;
  const status = LICENSE_STATUSES.includes(String(req.query.status)) ? String(req.query.status) : 'unverified';
  const rows = await db.contentLicense.findMany({
    where: { status },
    select: {
      id: true, contentType: true, sourceName: true, sourceUrl: true, licenseName: true,
      licenseUrl: true, rightsHolder: true, permissionRef: true, termsSummary: true,
      retrievedAt: true, status: true, verifiedAt: true,
    },
  });
  const sources = groupLicenceSources(rows);

  let labels = { hadith: [], ayah: [] };
  if (typeof db.$queryRaw === 'function' && sources.length) {
    // Labels are a convenience, not the decision: if the two grouped queries
    // fail, the cards still have to render so the reviewer can work.
    try {
      const [hadithLabels, ayahLabels] = await Promise.all([
      db.$queryRaw`
        SELECT cl.source_name AS "sourceName", cl.source_url AS "sourceUrl",
               hc.name_ar AS "nameAr", hc.name_en AS "nameEn", count(*)::int AS rows
          FROM content_licenses cl
          JOIN hadiths h ON h.id = cl.hadith_id
          JOIN hadith_books b ON b.id = h.book_id
          JOIN hadith_collections hc ON hc.id = b.collection_id
         WHERE cl.status = ${status}::"LicenseStatus" AND cl.content_type = 'HADITH'::"LicenseContentType"
         GROUP BY 1, 2, 3, 4
         ORDER BY rows DESC`,
      db.$queryRaw`
        SELECT cl.source_name AS "sourceName", cl.source_url AS "sourceUrl",
               s.number AS "surahNumber", s.name_ar AS "nameAr", count(*)::int AS rows
          FROM content_licenses cl
          JOIN ayahs a ON a.id = cl.ayah_id
          JOIN surahs s ON s.id = a.surah_id
         WHERE cl.status = ${status}::"LicenseStatus" AND cl.content_type = 'QURAN_AYAH'::"LicenseContentType"
         GROUP BY 1, 2, 3, 4
         ORDER BY 3`,
      ]);
      labels = { hadith: hadithLabels, ayah: ayahLabels };
    } catch (problem) {
      console.error('licence source labels unavailable:', problem.message);
    }
  }
  const attach = (type, list) => {
    for (const source of sources) {
      const entry = source.types.find((item) => item.type === type);
      if (!entry) continue;
      entry.labels = list
        .filter((row) => row.sourceName === source.sourceName && (row.sourceUrl ?? null) === source.sourceUrl)
        .map((row) => ({
          label: row.surahNumber ? `${row.nameAr} (${row.surahNumber})` : row.nameAr,
          labelEn: row.surahNumber ? `${row.nameEn ?? row.nameAr} (${row.surahNumber})` : (row.nameEn ?? row.nameAr),
          rows: row.rows,
        }));
    }
  };
  attach('HADITH', labels.hadith);
  attach('QURAN_AYAH', labels.ayah);

  res.json({
    status,
    count: sources.length,
    totalRows: sources.reduce((sum, source) => sum + source.rows, 0),
    sources: sources.map((source) => ({
      ...source,
      canClear: Boolean(source.licenseUrl || source.permissionRef),
      hasEvidence: Boolean(source.licenseUrl || source.permissionRef),
    })),
  });
}));

const sourceDecisionSchema = z.object({
  sourceName: z.string().trim().min(1).max(200),
  sourceUrl: z.string().trim().max(500).nullish(),
  status: z.enum(LICENSE_STATUSES),
  /** Which rows the decision is about. Defaults to the queue the card shows. */
  fromStatus: z.enum(LICENSE_STATUSES).default('unverified'),
  permissionRef: z.string().trim().max(500).optional(),
  licenseUrl: z.string().trim().url().max(500).optional(),
  termsSummary: z.string().trim().max(4000).optional(),
  reason: z.string().trim().max(500).optional(),
});

/**
 * One decision for every row from a source.
 *
 * Each row still has to be able to move, and clearing still needs the terms, so
 * a source decision can never approve something the per-row path would refuse.
 * The audit trail keeps both readings: one source-level row (who decided, when,
 * how many rows, from what to what) and a transition row per licence, so the
 * per-item question "who cleared this row and under which evidence" still has an
 * answer. The decision is reversible by posting the source back to `unverified`.
 */
router.post('/admin/licenses/sources/decision', requirePermission('licence:verify'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = sourceDecisionSchema.parse(req.body);
  const sourceUrl = body.sourceUrl ?? null;
  // Only the rows the reviewer is looking at. A row that already carries its
  // own verdict (cleared or rejected one by one) is not touched by a source
  // decision: that would silently overturn a decision someone made deliberately.
  const rows = await db.contentLicense.findMany({
    where: { sourceName: body.sourceName, sourceUrl, status: body.fromStatus },
  });
  if (!rows.length) throw notFound(`No ${body.fromStatus} licence rows from that source`);
  const untouched = await db.contentLicense.count({
    where: { sourceName: body.sourceName, sourceUrl, status: { not: body.fromStatus } },
  });

  const { apply, skipped } = planSourceDecision(rows, body.status, canTransition);
  const decidable = [];
  for (const row of apply) {
    const hasTerms = Boolean(body.permissionRef || body.licenseUrl || row.permissionRef || row.licenseUrl);
    if (body.status === 'cleared' && !hasTerms) {
      skipped.push({ id: row.id, reason: 'no_terms', from: row.status, to: body.status });
      continue;
    }
    decidable.push(row);
  }

  const now = new Date();
  const data = {
    status: body.status,
    verifiedById: req.user.id,
    verifiedAt: now,
    ...(body.permissionRef ? { permissionRef: body.permissionRef } : {}),
    ...(body.licenseUrl ? { licenseUrl: body.licenseUrl } : {}),
    ...(body.termsSummary ? { termsSummary: body.termsSummary } : {}),
  };
  const changed = decidable.length
    ? await db.contentLicense.updateMany({ where: { id: { in: decidable.map((row) => row.id) } }, data })
    : { count: 0 };

  const key = sourceKey({ sourceName: body.sourceName, sourceUrl });
  const from = [...new Set(rows.map((row) => row.status))].join('|');
  const sourceAudit = await writeAudit(db, {
    actorId: req.user.id,
    action: 'license.source_decision',
    entity: 'license_source',
    entityId: key,
    before: { status: from, rows: rows.length },
    after: {
      status: body.status, rows: changed.count, sourceName: body.sourceName, sourceUrl,
      ...(body.permissionRef ? { permissionRef: body.permissionRef } : {}),
      ...(body.reason ? { reason: body.reason } : {}),
    },
    ip: req.ip,
  });
  for (const row of decidable) {
    await writeAudit(db, {
      actorId: req.user.id,
      action: 'license.transition',
      entity: 'content_license',
      entityId: row.id,
      before: { status: row.status },
      after: { status: body.status, via: 'source', source: key },
      ip: req.ip,
    });
  }

  res.json({
    key,
    sourceName: body.sourceName,
    sourceUrl,
    status: body.status,
    requested: rows.length,
    changed: changed.count,
    untouched,
    skipped,
    auditId: sourceAudit?.id ?? null,
    decidedAt: now,
  });
}));

router.post('/admin/content/:type/:id/publish', requirePermission('content:publish'), handler(async (req, res) => {
  const { db } = req.ctx;
  const type = CONTENT[req.params.type];
  if (!type) throw badRequest(`Unknown content type: ${req.params.type}`);

  // Ayah ids are integers; everything else is a cuid. Cast once, so the licence
  // lookup and the update ask the database for the same value.
  const id = type.model === 'ayah' ? Number(req.params.id) : req.params.id;
  if (type.model === 'ayah' && !Number.isInteger(id)) throw badRequest('A verse id is a number');

  const licenses = await db.contentLicense.findMany({ where: { [type.column]: id } });
  assertPublishable(licenses, `${req.params.type} ${req.params.id}`);
  // Publishing is also the approval: a row that readers can see is not still
  // sitting at draft or pending_review in the review column.
  const row = await db[type.model].update({
    where: { id },
    data: { publishedAt: new Date(), reviewStatus: 'approved' },
  });
  await writeAudit(db, {
    actorId: req.user.id, action: 'content.publish', entity: req.params.type,
    entityId: req.params.id, after: { publishedAt: row.publishedAt }, ip: req.ip,
  });
  res.json({ published: true, row });
}));

router.get('/admin/audit-logs', requirePermission('audit:read'), handler(async (req, res) => {
  const { db } = req.ctx;
  const pager = paging(req.query, 100);
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip: pager.skip,
      take: pager.take,
      include: { actor: { select: { id: true, fullName: true, email: true } } },
    }),
    db.auditLog.count(),
  ]);
  res.json({ count: rows.length, ...pageMeta(total, pager), entries: rows });
}));

router.get('/admin/users', requirePermission('user:read'), handler(async (req, res) => {
  const { db } = req.ctx;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const filter = ['verified', 'unverified'].includes(req.query.filter) ? req.query.filter : '';
  const where = {
    deletedAt: null,
    ...(q ? {
      OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ],
    } : {}),
    ...(filter === 'verified' ? { emailVerifiedAt: { not: null } } : {}),
    ...(filter === 'unverified' ? { emailVerifiedAt: null } : {}),
  };
  const pager = paging(req.query);
  const [rows, matched, total, verified, unverified] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pager.skip,
      take: pager.take,
      select: { id: true, fullName: true, email: true, status: true, emailVerifiedAt: true, createdAt: true },
    }),
    db.user.count({ where }),
    db.user.count({ where: { deletedAt: null } }),
    db.user.count({ where: { deletedAt: null, emailVerifiedAt: { not: null } } }),
    db.user.count({ where: { deletedAt: null, emailVerifiedAt: null } }),
  ]);
  res.json({ count: rows.length, ...pageMeta(matched, pager), total, verified, unverified, users: rows });
}));

export default router;
