import { Router } from 'express';
import { z } from 'zod';
import { badRequest, conflict, forbidden, handler, notFound } from '../lib/errors.js';
import { authenticate } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import { notify } from '../lib/notify.js';

const router = Router();

const submissionSchema = z.object({
  amount: z.number().int().min(0),
  evidenceUrl: z.string().url().max(500).optional(),
  note: z.string().trim().max(2000).optional(),
});

router.get('/competitions', handler(async (req, res) => {
  const rows = await req.ctx.db.competition.findMany({
    where: { status: { in: ['published', 'running', 'closed', 'results'] } },
    orderBy: { endsAt: 'asc' },
    include: { _count: { select: { registrations: true } } },
  });
  res.json({ count: rows.length, competitions: rows });
}));

router.get('/competitions/:slug', handler(async (req, res) => {
  const row = await req.ctx.db.competition.findFirst({
    where: { slug: req.params.slug, status: { not: 'draft' } },
    include: { _count: { select: { registrations: true } } },
  });
  if (!row) throw notFound('No such competition');
  res.json(row);
}));

router.post('/competitions/:slug/register', authenticate, handler(async (req, res) => {
  const { db } = req.ctx;
  if (!req.user.emailVerifiedAt) throw forbidden('Verify your email before entering a competition');
  const competition = await db.competition.findFirst({
    where: { slug: req.params.slug, status: { in: ['published', 'running'] } },
  });
  if (!competition) throw notFound('This competition is not open');
  if (competition.endsAt < new Date()) throw badRequest('This competition has closed');

  const existing = await db.competitionRegistration.findUnique({
    where: { competitionId_userId: { competitionId: competition.id, userId: req.user.id } },
  });
  if (existing) throw conflict('You are already registered');

  const registration = await db.competitionRegistration.create({
    data: { competitionId: competition.id, userId: req.user.id },
  });
  await writeAudit(db, {
    actorId: req.user.id, action: 'competition.register', entity: 'competition',
    entityId: competition.id, ip: req.ip,
  });
  // FR-10-01: the reader hears that the entry went through, with the closing
  // date in the body so the notification is useful on its own.
  await notify(db, {
    userId: req.user.id,
    type: 'competition',
    titleAr: `تم تسجيلك في «${competition.titleAr}»`,
    titleEn: `You are registered for "${competition.titleEn}"`,
    bodyAr: `تُقبل المشاركات حتى ${competition.endsAt.toISOString().slice(0, 10)}.`,
    bodyEn: `Entries are accepted until ${competition.endsAt.toISOString().slice(0, 10)}.`,
    link: `/competitions/${competition.slug}`,
  });
  res.status(201).json(registration);
}));

router.post('/competitions/:slug/submissions', authenticate, handler(async (req, res) => {
  const { db } = req.ctx;
  if (!req.user.emailVerifiedAt) throw forbidden('Verify your email before submitting');
  const body = submissionSchema.parse(req.body);
  const competition = await db.competition.findFirst({
    where: { slug: req.params.slug, status: { in: ['published', 'running'] } },
  });
  if (!competition) throw notFound('This competition is not open');
  if (competition.endsAt < new Date()) throw badRequest('This competition has closed');

  const registration = await db.competitionRegistration.findUnique({
    where: { competitionId_userId: { competitionId: competition.id, userId: req.user.id } },
  });
  if (!registration) throw badRequest('Register for the competition first');

  const pending = await db.submission.count({ where: { registrationId: registration.id, status: 'pending' } });
  if (pending > 0) throw conflict('You already have an entry waiting for review');

  const submission = await db.submission.create({
    data: { ...body, unit: competition.unit, registrationId: registration.id, submittedById: req.user.id },
  });
  await writeAudit(db, {
    actorId: req.user.id, action: 'submission.create', entity: 'submission',
    entityId: submission.id, after: { ...body, unit: competition.unit, competitionId: competition.id }, ip: req.ip,
  });
  res.status(201).json(submission);
}));

/** The signed-in reader's own state for one competition. */
router.get('/competitions/:slug/me', authenticate, handler(async (req, res) => {
  const { db } = req.ctx;
  const competition = await db.competition.findFirst({
    where: { slug: req.params.slug, status: { not: 'draft' } },
  });
  if (!competition) throw notFound('No such competition');
  const registration = await db.competitionRegistration.findUnique({
    where: { competitionId_userId: { competitionId: competition.id, userId: req.user.id } },
    include: { submissions: { orderBy: { submittedAt: 'desc' } } },
  });
  res.json({ registered: Boolean(registration), registration: registration ?? null });
}));

router.get('/competitions/:slug/leaderboard', handler(async (req, res) => {
  const competition = await req.ctx.db.competition.findFirst({
    where: { slug: req.params.slug, status: { not: 'draft' } },
  });
  if (!competition) throw notFound('No such competition');
  const results = await req.ctx.db.competitionResult.findMany({
    where: { competitionId: competition.id },
    orderBy: [{ rank: 'asc' }],
    include: { user: { select: { fullName: true } } },
  });
  res.json({
    competition: {
      slug: competition.slug, titleAr: competition.titleAr,
      titleEn: competition.titleEn, status: competition.status,
    },
    count: results.length,
    results,
  });
}));

export default router;
