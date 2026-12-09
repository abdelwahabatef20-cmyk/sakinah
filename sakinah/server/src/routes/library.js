import { Router } from 'express';
import { z } from 'zod';
import { badRequest, handler, notFound } from '../lib/errors.js';
import { authenticate } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import { addFavourite, favouriteTarget, FAVOURITE_TYPES } from '../lib/favourites.js';

const router = Router();
router.use(authenticate);

const preferences = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  language: z.enum(['ar', 'en']).optional(),
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  readerFontSize: z.number().int().min(18).max(54).optional(),
  defaultReciter: z.string().trim().max(80).nullable().optional(),
});
const bookmark = z.object({
  ayahId: z.number().int().positive(),
  name: z.string().trim().min(1).max(80).default('Bookmark'),
  colour: z.string().trim().max(20).default('gold'),
  note: z.string().trim().max(2000).nullable().optional(),
});
const highlight = z.object({
  ayahId: z.number().int().positive(),
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
  colour: z.string().trim().max(20).default('gold'),
  note: z.string().trim().max(2000).nullable().optional(),
});
const session = z.object({
  surahId: z.number().int().min(1).max(114),
  fromAyah: z.number().int().min(1),
  toAyah: z.number().int().min(1),
  pages: z.number().int().min(0).max(604).default(0),
  seconds: z.number().int().min(1).max(86_400),
  device: z.string().trim().max(40).nullable().optional(),
  startedAt: z.coerce.date(),
  endedAt: z.coerce.date(),
});
const progress = z.object({
  surahId: z.number().int().min(1).max(114),
  ayahId: z.number().int().positive(),
  juz: z.number().int().min(1).max(30).nullable().optional(),
  page: z.number().int().min(1).max(604).nullable().optional(),
});

router.get('/', handler(async (req, res) => {
  const { id, fullName, email, language, theme, readerFontSize, defaultReciter, emailVerifiedAt } = req.user;
  res.json({ id, fullName, email, language, theme, readerFontSize, defaultReciter, emailVerified: Boolean(emailVerifiedAt) });
}));

router.patch('/', handler(async (req, res) => {
  const { db } = req.ctx;
  const data = preferences.parse(req.body);
  const before = { fullName: req.user.fullName, language: req.user.language, theme: req.user.theme, readerFontSize: req.user.readerFontSize };
  const user = await db.user.update({ where: { id: req.user.id }, data });
  await writeAudit(db, { actorId: req.user.id, action: 'user.update', entity: 'user', entityId: user.id, before, after: data, ip: req.ip });
  res.json({ id: user.id, fullName: user.fullName, language: user.language, theme: user.theme, readerFontSize: user.readerFontSize, defaultReciter: user.defaultReciter });
}));

// --- bookmarks
router.get('/bookmarks', handler(async (req, res) => {
  const rows = await req.ctx.db.bookmark.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: { ayah: { select: { surahId: true, numberInSurah: true, textUthmani: true } } },
  });
  res.json({ count: rows.length, bookmarks: rows });
}));

router.post('/bookmarks', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = bookmark.parse(req.body);
  const ayah = await db.ayah.findUnique({ where: { id: body.ayahId }, select: { id: true } });
  if (!ayah) throw notFound('No verse with that id');
  const row = await db.bookmark.create({ data: { ...body, userId: req.user.id } });
  await writeAudit(db, { actorId: req.user.id, action: 'bookmark.create', entity: 'bookmark', entityId: row.id, after: body, ip: req.ip });
  res.status(201).json(row);
}));

router.patch('/bookmarks/:id', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = bookmark.partial().omit({ ayahId: true }).parse(req.body);
  const existing = await db.bookmark.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw notFound('No such bookmark');
  res.json(await db.bookmark.update({ where: { id: existing.id }, data: body }));
}));

router.delete('/bookmarks/:id', handler(async (req, res) => {
  const { db } = req.ctx;
  const existing = await db.bookmark.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw notFound('No such bookmark');
  await db.bookmark.delete({ where: { id: existing.id } });
  await writeAudit(db, { actorId: req.user.id, action: 'bookmark.delete', entity: 'bookmark', entityId: existing.id, ip: req.ip });
  res.json({ deleted: true });
}));

// --- highlights
router.get('/highlights', handler(async (req, res) => {
  const ayahId = req.query.ayahId ? Number(req.query.ayahId) : undefined;
  const rows = await req.ctx.db.highlight.findMany({
    where: { userId: req.user.id, ...(ayahId ? { ayahId } : {}) },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ count: rows.length, highlights: rows });
}));

router.post('/highlights', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = highlight.parse(req.body);
  const ayah = await db.ayah.findUnique({ where: { id: body.ayahId }, select: { textUthmani: true } });
  if (!ayah) throw notFound('No verse with that id');
  if (body.endOffset > ayah.textUthmani.length) {
    throw badRequest(`endOffset is past the end of the verse (${ayah.textUthmani.length} characters)`);
  }
  if (body.endOffset <= body.startOffset) throw badRequest('endOffset must be greater than startOffset');
  const row = await db.highlight.create({ data: { ...body, userId: req.user.id } });
  await writeAudit(db, { actorId: req.user.id, action: 'highlight.create', entity: 'highlight', entityId: row.id, after: body, ip: req.ip });
  res.status(201).json(row);
}));

router.delete('/highlights/:id', handler(async (req, res) => {
  const { db } = req.ctx;
  const existing = await db.highlight.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw notFound('No such highlight');
  await db.highlight.delete({ where: { id: existing.id } });
  res.json({ deleted: true });
}));

// --- reading
router.get('/sessions', handler(async (req, res) => {
  const rows = await req.ctx.db.readingSession.findMany({ where: { userId: req.user.id }, orderBy: { startedAt: 'desc' }, take: 100 });
  const seconds = rows.reduce((total, row) => total + row.seconds, 0);
  const pages = rows.reduce((total, row) => total + row.pages, 0);
  res.json({ count: rows.length, totalSeconds: seconds, totalPages: pages, sessions: rows });
}));

router.post('/sessions', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = session.parse(req.body);
  if (body.endedAt <= body.startedAt) throw badRequest('endedAt must be after startedAt');
  const row = await db.readingSession.create({ data: { ...body, userId: req.user.id } });
  res.status(201).json(row);
}));

router.get('/progress', handler(async (req, res) => {
  const row = await req.ctx.db.readingProgress.findUnique({ where: { userId: req.user.id } });
  res.json(row ?? { progress: null });
}));

router.put('/progress', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = progress.parse(req.body);
  const row = await db.readingProgress.upsert({
    where: { userId: req.user.id },
    create: { ...body, userId: req.user.id },
    update: body,
  });
  res.json(row);
}));

// --- notifications
router.get('/notifications', handler(async (req, res) => {
  const rows = await req.ctx.db.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 100 });
  res.json({ count: rows.length, unread: rows.filter((row) => !row.readAt).length, notifications: rows });
}));

router.patch('/notifications/:id/read', handler(async (req, res) => {
  const { db } = req.ctx;
  const existing = await db.notification.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!existing) throw notFound('No such notification');
  res.json(await db.notification.update({ where: { id: existing.id }, data: { readAt: new Date() } }));
}));

router.post('/notifications/read-all', handler(async (req, res) => {
  const result = await req.ctx.db.notification.updateMany({ where: { userId: req.user.id, readAt: null }, data: { readAt: new Date() } });
  res.json({ marked: result.count });
}));
// --- favourites: four typed tables (lib/favourites.js)
const favouriteBody = z.object({ id: z.union([z.string().min(1), z.number().int().positive()]) });
const mergeBody = z.object({
  items: z.array(z.object({
    type: z.enum(['ayah', 'hadith', 'zikr', 'media']),
    id: z.union([z.string().min(1), z.number().int().positive()]),
  })).max(500),
});

router.get('/favourites', handler(async (req, res) => {
  const { db } = req.ctx;
  const requested = req.query.type ? [String(req.query.type)] : Object.keys(FAVOURITE_TYPES);
  const out = {};
  for (const key of requested) {
    const entry = favouriteTarget(key);
    if (!entry) throw badRequest(`Unknown favourite type: ${key}`);
    out[key] = await db[entry.model].findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
  }
  res.json({
    counts: Object.fromEntries(Object.entries(out).map(([key, rows]) => [key, rows.length])),
    favourites: out,
  });
}));

// Registered before /favourites/:type so "merge" is not read as a type.
router.post('/favourites/merge', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = mergeBody.parse(req.body);
  let added = 0;
  let already = 0;
  const skipped = [];
  for (const item of body.items) {
    const entry = favouriteTarget(item.type);
    if (!entry) { skipped.push(item); continue; }
    try {
      const result = await addFavourite(db, { userId: req.user.id, type: item.type, targetId: entry.cast(item.id) });
      if (result.created) added += 1; else already += 1;
    } catch {
      skipped.push(item);
    }
  }
  if (added) {
    await writeAudit(db, {
      actorId: req.user.id, action: 'favourite.merge', entity: 'favourite',
      after: { added, already, skipped: skipped.length }, ip: req.ip,
    });
  }
  res.json({ added, already, skipped });
}));

router.post('/favourites/:type', handler(async (req, res) => {
  const { db } = req.ctx;
  const body = favouriteBody.parse(req.body);
  const entry = favouriteTarget(req.params.type);
  if (!entry) throw badRequest(`Unknown favourite type: ${req.params.type}`);
  const result = await addFavourite(db, { userId: req.user.id, type: req.params.type, targetId: entry.cast(body.id) });
  if (result.created) {
    await writeAudit(db, {
      actorId: req.user.id, action: 'favourite.create', entity: req.params.type, entityId: body.id, ip: req.ip,
    });
  }
  res.status(result.created ? 201 : 200).json({ created: result.created, favourite: result.row });
}));

router.delete('/favourites/:type/:id', handler(async (req, res) => {
  const { db } = req.ctx;
  const entry = favouriteTarget(req.params.type);
  if (!entry) throw badRequest(`Unknown favourite type: ${req.params.type}`);
  const where = { userId: req.user.id, [entry.field]: entry.cast(req.params.id) };
  const existing = await db[entry.model].findFirst({ where });
  if (!existing) throw notFound('Not in your favourites');
  await db[entry.model].delete({ where: { id: existing.id } });
  res.json({ deleted: true });
}));

export default router;
