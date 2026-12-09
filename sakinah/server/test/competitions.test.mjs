/**
 * Running a competition, admin side.
 *
 * These tests are about the decisions, not the plumbing: a competition cannot
 * skip a step, an entry cannot be judged before judging opens, a rejection has
 * to say why, and the leaderboard is built from approved work only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession, COOKIE_NAME } from '../src/lib/session.js';

const SECRET = 'test-secret';

const userWith = (...keys) => ({
  id: 'user-admin',
  email: 'admin@example.com',
  status: 'active',
  deletedAt: null,
  emailVerifiedAt: new Date(),
  roles: [{ role: { permissions: keys.map((key) => ({ permission: { key } })) } }],
});

let CURRENT = userWith('competition:manage');

const day = (offset) => new Date(Date.now() + offset * 24 * 60 * 60 * 1000);

function makeDb(seed = {}) {
  const state = {
    competitions: seed.competitions ?? [],
    registrations: seed.registrations ?? [],
    submissions: seed.submissions ?? [],
    results: seed.results ?? [],
    reviews: [],
    audit: [],
  };
  let seq = 0;
  const nextId = (prefix) => `${prefix}-${++seq}`;

  return {
    state,
    user: { findUnique: async () => ({ ...CURRENT }) },
    auditLog: { create: async ({ data }) => { state.audit.push(data); return data; } },
    notification: {
      create: async ({ data }) => { (state.notifications ??= []).push(data); return { id: `n-${state.notifications.length}`, ...data }; },
      createMany: async ({ data }) => { (state.notifications ??= []).push(...data); return { count: data.length }; },
    },
    $transaction: async (operations) => Promise.all(operations),
    competition: {
      findMany: async () => state.competitions.map((row) => ({
        ...row,
        _count: {
          registrations: state.registrations.filter((entry) => entry.competitionId === row.id).length,
          results: state.results.filter((entry) => entry.competitionId === row.id).length,
        },
      })),
      findUnique: async ({ where }) => {
        if (where.id) return state.competitions.find((row) => row.id === where.id) ?? null;
        if (where.slug) return state.competitions.find((row) => row.slug === where.slug) ?? null;
        return null;
      },
      findFirst: async ({ where }) => state.competitions.find((row) => (
        row.slug === where.slug && (!where.status || where.status.in.includes(row.status))
      )) ?? null,
      create: async ({ data }) => {
        const row = { id: nextId('comp'), createdAt: new Date(), ...data };
        state.competitions.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = state.competitions.find((item) => item.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
    competitionRegistration: {
      findMany: async ({ where, include }) => state.registrations
        .filter((row) => row.competitionId === where.competitionId)
        .map((row) => {
          const wanted = include?.submissions?.where?.status;
          const submissions = state.submissions.filter((item) => (
            item.registrationId === row.id && (!wanted || item.status === wanted)
          ));
          return { ...row, submissions };
        }),
      findUnique: async ({ where }) => {
        const key = where.competitionId_userId;
        return state.registrations.find((row) => row.competitionId === key.competitionId && row.userId === key.userId) ?? null;
      },
      create: async ({ data }) => {
        const row = { id: nextId('reg'), registeredAt: new Date(), ...data };
        state.registrations.push(row);
        return row;
      },
    },
    submission: {
      findUnique: async ({ where }) => {
        const row = state.submissions.find((item) => item.id === where.id);
        if (!row) return null;
        const registration = state.registrations.find((item) => item.id === row.registrationId);
        const competition = state.competitions.find((item) => item.id === registration.competitionId);
        return { ...row, registration: { ...registration, competition } };
      },
      update: async ({ where, data }) => {
        const row = state.submissions.find((item) => item.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
    submissionReview: {
      create: async ({ data }) => { state.reviews.push(data); return data; },
    },
    competitionResult: {
      deleteMany: async ({ where }) => {
        const before = state.results.length;
        state.results = state.results.filter((row) => row.competitionId !== where.competitionId);
        return { count: before - state.results.length };
      },
      createMany: async ({ data }) => { state.results.push(...data); return { count: data.length }; },
    },
  };
}

async function boot(db) {
  const app = createApp({ db, config: { sessionSecret: SECRET, secureCookies: false, exposeDevCodes: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cookie = `${COOKIE_NAME}=${signSession({ userId: 'user-admin', tokenId: 'token-1' }, SECRET)}`;
  const call = (method, path, body) => fetch(`${base}${path}`, {
    method,
    headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body),
    patch: (path, body) => call('PATCH', path, body),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

const validCompetition = () => ({
  slug: 'ramadan-1448',
  titleAr: 'مسابقة رمضان',
  titleEn: 'Ramadan competition',
  type: 'reading',
  startsAt: day(-1).toISOString(),
  endsAt: day(10).toISOString(),
});

test('a competition is created as a draft, and its dates have to make sense', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb();
  const app = await boot(db);
  try {
    const created = await app.post('/admin/competitions', validCompetition());
    assert.equal(created.status, 201);
    const body = await created.json();
    assert.equal(body.status, 'draft');
    assert.equal(body.slug, 'ramadan-1448');
    assert.ok(db.state.audit.some((row) => row.action === 'competition.create'));

    const backwards = await app.post('/admin/competitions', {
      ...validCompetition(),
      slug: 'backwards',
      startsAt: day(5).toISOString(),
      endsAt: day(1).toISOString(),
    });
    assert.equal(backwards.status, 400);
    assert.match((await backwards.json()).error.message, /end after it starts/);

    const duplicate = await app.post('/admin/competitions', validCompetition());
    assert.equal(duplicate.status, 409);
  } finally {
    await app.close();
  }
});

test('a competition cannot skip a step', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'x', status: 'draft', startsAt: day(0), endsAt: day(5), createdById: 'user-admin' }],
  });
  const app = await boot(db);
  try {
    const jump = await app.patch('/admin/competitions/comp-1', { status: 'running' });
    assert.equal(jump.status, 400);
    assert.match((await jump.json()).error.message, /draft to running/);

    const publish = await app.patch('/admin/competitions/comp-1', { status: 'published' });
    assert.equal(publish.status, 200);
    assert.equal((await publish.json()).status, 'published');

    const finalise = await app.post('/admin/competitions/comp-1/finalise', {});
    assert.equal(finalise.status, 400);
    assert.match((await finalise.json()).error.message, /Only a closed competition/);
  } finally {
    await app.close();
  }
});

test('a competition is scored in one unit, chosen when it is created', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb();
  const app = await boot(db);
  try {
    const inJuz = await app.post('/admin/competitions', { ...validCompetition(), unit: 'juz' });
    assert.equal(inJuz.status, 201);
    assert.equal((await inJuz.json()).unit, 'juz');

    const plain = await app.post('/admin/competitions', { ...validCompetition(), slug: 'plain' });
    assert.equal((await plain.json()).unit, 'pages');

    const wrong = await app.post('/admin/competitions', { ...validCompetition(), slug: 'wrong', unit: 'kilograms' });
    assert.equal(wrong.status, 400);
  } finally {
    await app.close();
  }
});

test('the unit cannot change once the competition has started', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'x', status: 'running', unit: 'pages', startsAt: day(0), endsAt: day(5), createdById: 'user-admin' }],
  });
  const app = await boot(db);
  try {
    const blocked = await app.patch('/admin/competitions/comp-1', { unit: 'juz' });
    assert.equal(blocked.status, 400);
    assert.match((await blocked.json()).error.message, /only change while the competition is a draft/);
  } finally {
    await app.close();
  }
});

function judged(competitionStatus = 'running') {
  return makeDb({
    competitions: [{ id: 'comp-1', slug: 'x', status: competitionStatus, startsAt: day(-2), endsAt: day(2), createdById: 'user-admin' }],
    registrations: [{ id: 'reg-1', competitionId: 'comp-1', userId: 'user-a', registeredAt: day(-1) }],
    submissions: [{
      id: 'sub-1', registrationId: 'reg-1', submittedById: 'user-a', amount: 3, unit: 'juz',
      status: 'pending', submittedAt: day(-1), reviewedAt: null, reviewReason: null,
    }],
  });
}

test('judging an entry records the decision, needs a reason to reject, and happens once', async () => {
  CURRENT = userWith('competition:manage');
  const db = judged('running');
  const app = await boot(db);
  try {
    const noReason = await app.post('/admin/submissions/sub-1/review', { decision: 'rejected' });
    assert.equal(noReason.status, 400);
    assert.match((await noReason.json()).error.message, /why the entry was rejected/);

    const approved = await app.post('/admin/submissions/sub-1/review', { decision: 'approved', reason: 'matches the record' });
    assert.equal(approved.status, 200);
    assert.equal((await approved.json()).status, 'approved');
    assert.equal(db.state.reviews.length, 1);
    assert.equal(db.state.reviews[0].decision, 'approved');
    assert.ok(db.state.audit.some((row) => row.action === 'submission.review' && row.after.status === 'approved'));

    const twice = await app.post('/admin/submissions/sub-1/review', { decision: 'rejected', reason: 'again' });
    assert.equal(twice.status, 409);
  } finally {
    await app.close();
  }
});

test('an entry cannot be judged while the competition is still a draft', async () => {
  CURRENT = userWith('competition:manage');
  const db = judged('draft');
  const app = await boot(db);
  try {
    const response = await app.post('/admin/submissions/sub-1/review', { decision: 'approved' });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error.message, /running or closed/);
    assert.equal(db.state.reviews.length, 0);
  } finally {
    await app.close();
  }
});

test('finalising ranks approved work only, and a tie goes to whoever got there first', async () => {
  CURRENT = userWith('competition:manage');
  const earlier = new Date(Date.now() - 60_000);
  const later = new Date();
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'x', status: 'closed', startsAt: day(-9), endsAt: day(-1), createdById: 'user-admin' }],
    registrations: [
      { id: 'reg-a', competitionId: 'comp-1', userId: 'user-a', registeredAt: day(-8) },
      { id: 'reg-b', competitionId: 'comp-1', userId: 'user-b', registeredAt: day(-8) },
      { id: 'reg-c', competitionId: 'comp-1', userId: 'user-c', registeredAt: day(-8) },
    ],
    submissions: [
      { id: 'sub-a1', registrationId: 'reg-a', submittedById: 'user-a', amount: 10, unit: 'pages', status: 'approved', submittedAt: day(-7), reviewedAt: earlier },
      { id: 'sub-a2', registrationId: 'reg-a', submittedById: 'user-a', amount: 5, unit: 'pages', status: 'approved', submittedAt: day(-6), reviewedAt: later },
      { id: 'sub-b1', registrationId: 'reg-b', submittedById: 'user-b', amount: 20, unit: 'pages', status: 'approved', submittedAt: day(-6), reviewedAt: later },
      { id: 'sub-c1', registrationId: 'reg-c', submittedById: 'user-c', amount: 15, unit: 'pages', status: 'rejected', submittedAt: day(-6), reviewedAt: later },
      { id: 'sub-c2', registrationId: 'reg-c', submittedById: 'user-c', amount: 15, unit: 'pages', status: 'pending', submittedAt: day(-5), reviewedAt: null },
    ],
  });
  const app = await boot(db);
  try {
    const response = await app.post('/admin/competitions/comp-1/finalise', {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ranked, 2, 'only two people have approved work');

    const ordered = [...db.state.results].sort((a, b) => a.rank - b.rank);
    assert.deepEqual(ordered.map((row) => [row.userId, row.rank, row.approvedUnits]), [
      ['user-b', 1, 20],
      ['user-a', 2, 15],
    ]);
    assert.equal(db.state.competitions[0].status, 'results');
    assert.ok(db.state.audit.some((row) => row.action === 'competition.finalise' && row.after.ranked === 2));

    // A rejected entry and a pending one are never counted.
    assert.ok(!ordered.some((row) => row.userId === 'user-c'));
  } finally {
    await app.close();
  }
});

test('finalising a competition with nothing approved is refused', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'x', status: 'closed', startsAt: day(-9), endsAt: day(-1), createdById: 'user-admin' }],
    registrations: [{ id: 'reg-a', competitionId: 'comp-1', userId: 'user-a', registeredAt: day(-8) }],
    submissions: [{ id: 'sub-a', registrationId: 'reg-a', submittedById: 'user-a', amount: 4, unit: 'pages', status: 'pending', submittedAt: day(-7), reviewedAt: null }],
  });
  const app = await boot(db);
  try {
    const response = await app.post('/admin/competitions/comp-1/finalise', {});
    assert.equal(response.status, 400);
    assert.match((await response.json()).error.message, /nothing to rank/);
    assert.equal(db.state.competitions[0].status, 'closed');
  } finally {
    await app.close();
  }
});

test('running a competition needs competition:manage', async () => {
  CURRENT = userWith('content:review');
  const db = makeDb();
  const app = await boot(db);
  try {
    const created = await app.post('/admin/competitions', validCompetition());
    assert.equal(created.status, 403);
    assert.equal(db.state.competitions.length, 0);
  } finally {
    await app.close();
  }
});

/* ---- FR-10: the reader hears what happened to their entry ---------------- */

test('entering a competition leaves the reader a notification they can act on', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'ramadan', titleAr: 'مسابقة رمضان', titleEn: 'Ramadan competition', status: 'running', startsAt: day(-2), endsAt: day(5), createdById: 'user-admin' }],
  });
  const app = await boot(db);
  try {
    const response = await app.post('/competitions/ramadan/register', {});
    assert.equal(response.status, 201);

    const welcome = db.state.notifications?.find((row) => row.titleAr.includes('مسابقة رمضان'));
    assert.ok(welcome, 'registering writes a notification');
    assert.equal(welcome.userId, CURRENT.id);
    assert.equal(welcome.link, '/competitions/ramadan');
    assert.match(welcome.titleEn, /Ramadan competition/, 'both languages are stored on the row');
  } finally {
    await app.close();
  }
});

test('a rejection reaches the reader with the reviewer reason', async () => {
  CURRENT = userWith('competition:manage');
  const db = makeDb({
    competitions: [{ id: 'comp-1', slug: 'ramadan', titleAr: 'مسابقة رمضان', titleEn: 'Ramadan competition', status: 'running', startsAt: day(-2), endsAt: day(5), createdById: 'user-admin' }],
    registrations: [{ id: 'reg-a', competitionId: 'comp-1', userId: 'user-a', registeredAt: day(-1) }],
    submissions: [{ id: 'sub-a', registrationId: 'reg-a', submittedById: 'user-a', amount: 3, unit: 'pages', status: 'pending', submittedAt: day(-1), reviewedAt: null }],
  });
  const app = await boot(db);
  try {
    const response = await app.post('/admin/submissions/sub-a/review', { decision: 'rejected', reason: 'الصورة غير واضحة' });
    assert.equal(response.status, 200);

    const notice = db.state.notifications?.find((row) => row.userId === 'user-a');
    assert.ok(notice, 'the submitter is told');
    assert.match(notice.titleAr, /رُفض/);
    assert.match(notice.bodyAr, /الصورة غير واضحة/, 'the reason is carried as written');
  } finally {
    await app.close();
  }
});
