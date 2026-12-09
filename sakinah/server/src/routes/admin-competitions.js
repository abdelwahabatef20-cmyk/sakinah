/**
 * Running a competition, from the admin side.
 *
 * A competition moves draft -> published -> running -> closed -> results, and
 * every step is a decision someone makes, so each one is checked here and
 * written to the audit log. Entries are judged one at a time with a reason,
 * and the ranking is computed from approved entries only: the numbers a person
 * sees on the leaderboard are the sum of what a reviewer approved, never what
 * someone typed into a form.
 */
import { Router } from 'express';
import { z } from 'zod';
import { badRequest, conflict, handler, notFound } from '../lib/errors.js';
import { authenticate, requirePermission } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import { notify, notifyMany } from '../lib/notify.js';

const router = Router();
router.use('/admin', authenticate);

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{2,59}$/, 'Use lowercase letters, numbers and dashes');
const date = z.coerce.date();

const createSchema = z.object({
  slug,
  titleAr: z.string().trim().min(3).max(160),
  titleEn: z.string().trim().min(3).max(160),
  descriptionAr: z.string().trim().max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  rulesAr: z.string().trim().max(4000).optional(),
  rulesEn: z.string().trim().max(4000).optional(),
  type: z.enum(['recitation', 'memorisation', 'reading', 'tafsir']).default('recitation'),
  unit: z.enum(['pages', 'juz', 'score']).default('pages'),
  startsAt: date,
  endsAt: date,
});
const patchSchema = createSchema.partial().extend({
  status: z.enum(['draft', 'published', 'running', 'closed']).optional(),
});
const reviewSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reason: z.string().trim().max(2000).optional(),
});

/** Status moves a competition may make by hand; `results` comes from finalising. */
const TRANSITIONS = {
  draft: ['published'],
  published: ['running', 'draft', 'closed'],
  running: ['closed'],
  closed: [],
  results: [],
};

router.get('/admin/competitions', requirePermission('competition:manage'), handler(async (req, res) => {
  const rows = await req.ctx.db.competition.findMany({
    orderBy: [{ createdAt: 'desc' }],
    include: { _count: { select: { registrations: true, results: true } } },
  });
  res.json({ count: rows.length, competitions: rows });
}));

router.post('/admin/competitions', requirePermission('competition:manage'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = createSchema.parse(req.body);
  if (body.endsAt <= body.startsAt) throw badRequest('The competition has to end after it starts');
  const existing = await db.competition.findUnique({ where: { slug: body.slug } });
  if (existing) throw conflict('That slug is already used by another competition');

  const row = await db.competition.create({ data: { ...body, status: 'draft', createdById: req.user.id } });
  await writeAudit(db, {
    actorId: req.user.id, action: 'competition.create', entity: 'competition',
    entityId: row.id, after: { slug: row.slug, status: row.status }, ip: req.ip,
  });
  res.status(201).json(row);
}));

router.patch('/admin/competitions/:id', requirePermission('competition:manage'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = patchSchema.parse(req.body);
  const existing = await db.competition.findUnique({ where: { id: req.params.id } });
  if (!existing) throw notFound('No such competition');
  if (body.unit && body.unit !== existing.unit && existing.status !== 'draft') {
    throw badRequest('The unit can only change while the competition is a draft');
  }

  if (body.status && body.status !== existing.status && !(TRANSITIONS[existing.status] ?? []).includes(body.status)) {
    throw badRequest(`A competition cannot go from ${existing.status} to ${body.status}`);
  }
  if (body.slug && body.slug !== existing.slug) {
    const taken = await db.competition.findUnique({ where: { slug: body.slug } });
    if (taken) throw conflict('That slug is already used by another competition');
  }
  const startsAt = body.startsAt ?? existing.startsAt;
  const endsAt = body.endsAt ?? existing.endsAt;
  if (endsAt <= startsAt) throw badRequest('The competition has to end after it starts');

  const row = await db.competition.update({ where: { id: existing.id }, data: body });
  await writeAudit(db, {
    actorId: req.user.id, action: 'competition.update', entity: 'competition',
    entityId: row.id,
    before: { status: existing.status, startsAt: existing.startsAt, endsAt: existing.endsAt },
    after: { status: row.status, startsAt: row.startsAt, endsAt: row.endsAt },
    ip: req.ip,
  });
  res.json(row);
}));

router.get('/admin/competitions/:id/entries', requirePermission('competition:manage'), handler(async (req, res) => {
  const competition = await req.ctx.db.competition.findUnique({ where: { id: req.params.id } });
  if (!competition) throw notFound('No such competition');
  const registrations = await req.ctx.db.competitionRegistration.findMany({
    where: { competitionId: competition.id },
    orderBy: { registeredAt: 'asc' },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      submissions: { orderBy: { submittedAt: 'desc' } },
    },
  });
  const pending = registrations.reduce(
    (total, entry) => total + entry.submissions.filter((row) => row.status === 'pending').length,
    0,
  );
  res.json({ competition, count: registrations.length, pending, entries: registrations });
}));

router.post('/admin/submissions/:id/review', requirePermission('competition:manage'), handler(async (req, res) => {
  const { db } = req.ctx;
  const body = reviewSchema.parse(req.body);
  if (body.decision === 'rejected' && !body.reason) throw badRequest('Say why the entry was rejected');

  const submission = await db.submission.findUnique({
    where: { id: req.params.id },
    include: { registration: { include: { competition: true } } },
  });
  if (!submission) throw notFound('No such entry');
  const competition = submission.registration.competition;
  if (!['running', 'closed'].includes(competition.status)) {
    throw badRequest(`Entries can only be judged while a competition is running or closed (this one is ${competition.status})`);
  }
  if (submission.status !== 'pending') throw conflict('That entry has already been judged');

  const reviewedAt = new Date();
  const [row] = await db.$transaction([
    db.submission.update({
      where: { id: submission.id },
      data: { status: body.decision, reviewedAt, reviewReason: body.reason ?? null },
    }),
    db.submissionReview.create({
      data: { submissionId: submission.id, reviewerId: req.user.id, decision: body.decision, reason: body.reason ?? null, reviewedAt },
    }),
  ]);
  await writeAudit(db, {
    actorId: req.user.id, action: 'submission.review', entity: 'submission',
    entityId: submission.id,
    before: { status: submission.status },
    after: { status: body.decision, reason: body.reason ?? null, competitionId: competition.id },
    ip: req.ip,
  });
  // FR-10-02: the person who submitted hears the decision, and why when it was
  // a rejection. The reason is the reviewer's own words, kept as written.
  const approved = body.decision === 'approved';
  await notify(db, {
    userId: submission.submittedById,
    type: 'competition',
    titleAr: approved
      ? `قُبل عملك في «${competition.titleAr}»`
      : `رُفض عملك في «${competition.titleAr}»`,
    titleEn: approved
      ? `Your entry was accepted in "${competition.titleEn}"`
      : `Your entry was rejected in "${competition.titleEn}"`,
    bodyAr: body.reason ? `سبب القرار: ${body.reason}` : null,
    bodyEn: body.reason ? `Reason: ${body.reason}` : null,
    link: `/competitions/${competition.slug}`,
  });
  res.json(row);
}));

router.post('/admin/competitions/:id/finalise', requirePermission('competition:manage'), handler(async (req, res) => {
  const { db } = req.ctx;
  const competition = await db.competition.findUnique({ where: { id: req.params.id } });
  if (!competition) throw notFound('No such competition');
  if (competition.status !== 'closed') {
    throw badRequest(`Only a closed competition can be finalised (this one is ${competition.status})`);
  }

  const registrations = await db.competitionRegistration.findMany({
    where: { competitionId: competition.id },
    include: { submissions: { where: { status: 'approved' } } },
  });

  const ranked = registrations
    .map((entry) => ({
      userId: entry.userId,
      approvedUnits: entry.submissions.reduce((sum, row) => sum + row.amount, 0),
      firstApprovedAt: entry.submissions.reduce(
        (earliest, row) => (!earliest || row.reviewedAt < earliest ? row.reviewedAt : earliest),
        null,
      ),
    }))
    .filter((row) => row.approvedUnits > 0)
    // Most approved work wins; a tie goes to whoever got there first.
    .sort((a, b) => (
      b.approvedUnits - a.approvedUnits
      || (a.firstApprovedAt?.getTime() ?? 0) - (b.firstApprovedAt?.getTime() ?? 0)
      || a.userId.localeCompare(b.userId)
    ));

  if (ranked.length === 0) throw badRequest('No approved entries, so there is nothing to rank');

  const finalisedAt = new Date();
  await db.competitionResult.deleteMany({ where: { competitionId: competition.id } });
  await db.competitionResult.createMany({
    data: ranked.map((row, index) => ({
      competitionId: competition.id,
      userId: row.userId,
      rank: index + 1,
      score: row.approvedUnits,
      approvedUnits: row.approvedUnits,
      finalisedAt,
    })),
  });
  await db.competition.update({ where: { id: competition.id }, data: { status: 'results' } });
  await writeAudit(db, {
    actorId: req.user.id, action: 'competition.finalise', entity: 'competition',
    entityId: competition.id,
    before: { status: competition.status },
    after: { status: 'results', ranked: ranked.length },
    ip: req.ip,
  });

  // FR-10-04: everyone registered hears the results, ranked or not, so nobody
  // is left wondering whether their entry counted.
  const rankByUser = new Map(ranked.map((row, index) => [row.userId, index + 1]));
  await notifyMany(db, registrations.map((entry) => entry.userId), {
    type: 'competition',
    titleAr: `أُعلنت نتائج «${competition.titleAr}»`,
    titleEn: `Results are out for "${competition.titleEn}"`,
    bodyAr: 'افتح المسابقة لترى الترتيب.',
    bodyEn: 'Open the competition to see the standings.',
    link: `/competitions/${competition.slug}`,
  });
  for (const [userId, rank] of rankByUser) {
    await notify(db, {
      userId,
      type: 'competition',
      titleAr: `ترتيبك في «${competition.titleAr}»: ${rank}`,
      titleEn: `Your place in "${competition.titleEn}": ${rank}`,
      link: `/competitions/${competition.slug}`,
    });
  }

  res.json({
    finalised: true,
    ranked: ranked.length,
    results: ranked.map((row, index) => ({ rank: index + 1, userId: row.userId, approvedUnits: row.approvedUnits })),
  });
}));

export default router;
