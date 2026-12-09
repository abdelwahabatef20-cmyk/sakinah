/**
 * Authoring: a row typed in the dashboard.
 *
 * The three promises this file checks are the ones that keep authoring from
 * becoming a way around the licence gate: a new row is a draft, it gets its own
 * unverified licence row built from the source the author named, and publishing
 * it is refused until that licence is cleared. It also checks that every write
 * records who did it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession, COOKIE_NAME } from '../src/lib/session.js';

const SECRET = 'test-secret';
const ADMIN = {
  id: 'admin-1',
  fullName: 'Sakinah Admin',
  email: 'admin@example.com',
  status: 'active',
  deletedAt: null,
  emailVerifiedAt: new Date(),
  roles: [
    {
      role: {
        permissions: [
          { permission: { key: 'content:publish' } },
          { permission: { key: 'content:review' } },
          { permission: { key: 'licence:read' } },
        ],
      },
    },
  ],
};

function makeDb() {
  const hadiths = [];
  const licences = [];
  const audits = [];
  let sequence = 0;

  const db = {
    user: { findUnique: async () => ADMIN },
    hadith: {
      create: async ({ data }) => {
        const row = {
          id: `hadith-${++sequence}`,
          publishedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          numberInBook: data.numberInBook,
          textAr: data.textAr,
          textEn: data.textEn ?? null,
          narrator: data.narrator ?? null,
          grade: data.grade ?? null,
          gradeBy: data.gradeBy ?? null,
          reference: data.reference ?? null,
          reviewStatus: data.reviewStatus,
          createdById: data.createdById,
          updatedById: null,
        };
        hadiths.push(row);
        return row;
      },
      findUnique: async ({ where }) => hadiths.find((row) => row.id === where.id) ?? null,
      findMany: async () => hadiths.map((row) => ({
        ...row,
        book: { nameAr: 'صحيح البخاري', nameEn: 'Sahih al-Bukhari' },
        createdBy: { id: row.createdById, fullName: 'Sakinah Admin' },
        updatedBy: null,
        licenses: licences.filter((licence) => licence.hadithId === row.id).map((licence) => ({
          id: licence.id,
          status: licence.status,
          sourceName: licence.sourceName,
        })),
      })),
      count: async () => hadiths.length,
      update: async ({ where, data }) => {
        const row = hadiths.find((entry) => entry.id === where.id);
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
    },
    contentLicense: {
      create: async ({ data }) => {
        const row = { id: `licence-${++sequence}`, ...data };
        licences.push(row);
        return row;
      },
      findMany: async ({ where }) => licences.filter((licence) => {
        const [key, value] = Object.entries(where)[0];
        return licence[key] === value;
      }),
    },
    auditLog: {
      create: async ({ data }) => {
        audits.push(data);
        return { id: `audit-${audits.length}`, ...data };
      },
    },
  };

  return { db, hadiths, licences, audits };
}

async function boot(store) {
  const app = createApp({ db: store.db, config: { sessionSecret: SECRET, secureCookies: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cookie = `${COOKIE_NAME}=${signSession({ userId: ADMIN.id, tokenId: 'token-1' }, SECRET)}`;
  const send = (method, path, body) => fetch(base + path, {
    method,
    headers: { cookie, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { close: () => new Promise((resolve) => server.close(resolve)), send };
}

const draft = {
  bookId: 'book-1',
  numberInBook: 7,
  textAr: 'إنما الأعمال بالنيات',
  narrator: 'عمر بن الخطاب',
  sourceName: 'صحيح البخاري، الطبعة الأميرية',
  sourceUrl: 'https://example.org/bukhari',
  termsNote: 'الطبعة الأميرية: ملك عام',
};

test('a typed row is created as a draft, by the signed-in author', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    const response = await app.send('POST', '/admin/authoring/hadith', draft);
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.reviewStatus, 'draft');
    assert.equal(body.licenceStatus, 'unverified');

    const row = store.hadiths[0];
    assert.equal(row.reviewStatus, 'draft');
    assert.equal(row.createdById, ADMIN.id);
    assert.equal(row.publishedAt, null, 'authoring must never publish');

    assert.equal(store.licences.length, 1);
    assert.equal(store.licences[0].status, 'unverified');
    assert.equal(store.licences[0].sourceName, draft.sourceName);
    assert.equal(store.licences[0].hadithId, row.id);

    assert.equal(store.audits.length, 1);
    assert.equal(store.audits[0].action, 'hadith.create');
    assert.equal(store.audits[0].actorId, ADMIN.id);
  } finally {
    await app.close();
  }
});

test('the source is required: a row cannot be created without saying where it came from', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    const response = await app.send('POST', '/admin/authoring/hadith', { ...draft, sourceName: '' });
    assert.equal(response.status, 400);
    assert.equal(store.hadiths.length, 0);
    assert.equal(store.licences.length, 0);
  } finally {
    await app.close();
  }
});

test('publishing a fresh draft is refused until its licence is cleared, then allowed', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    const created = await (await app.send('POST', '/admin/authoring/hadith', draft)).json();

    const blocked = await app.send('POST', `/admin/content/hadith/${created.id}/publish`);
    assert.equal(blocked.status, 409);
    assert.equal(store.hadiths[0].publishedAt, null);

    // What a reviewer does on the licence screen.
    store.licences[0].status = 'cleared';

    const allowed = await app.send('POST', `/admin/content/hadith/${created.id}/publish`);
    assert.equal(allowed.status, 200);
    assert.ok(store.hadiths[0].publishedAt instanceof Date);
    assert.equal(store.hadiths[0].reviewStatus, 'approved', 'a published row is an approved row');
  } finally {
    await app.close();
  }
});

test('an edit records who changed what, and leaves a status change out of a draft publish path', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    const created = await (await app.send('POST', '/admin/authoring/hadith', draft)).json();

    const response = await app.send('PATCH', `/admin/authoring/hadith/${created.id}`, {
      textAr: 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى',
      reviewStatus: 'pending_review',
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).changed, 2);

    const row = store.hadiths[0];
    assert.equal(row.updatedById, ADMIN.id);
    assert.equal(row.reviewStatus, 'pending_review');

    const audit = store.audits.at(-1);
    assert.equal(audit.action, 'hadith.update');
    assert.equal(audit.before.textAr, draft.textAr);
    assert.equal(audit.after.textAr, row.textAr);
  } finally {
    await app.close();
  }
});

test('a published row cannot be pushed back to draft from the authoring form', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    const created = await (await app.send('POST', '/admin/authoring/hadith', draft)).json();
    store.licences[0].status = 'cleared';
    await app.send('POST', `/admin/content/hadith/${created.id}/publish`);

    const response = await app.send('PATCH', `/admin/authoring/hadith/${created.id}`, { reviewStatus: 'pending_review' });
    assert.equal(response.status, 409);
    assert.equal(store.hadiths[0].reviewStatus, 'approved');
    assert.ok(store.hadiths[0].publishedAt, 'the row stays published');
  } finally {
    await app.close();
  }
});

test('the list shows the author, the licence state and the position of each row', async () => {
  const store = makeDb();
  const app = await boot(store);
  try {
    await app.send('POST', '/admin/authoring/hadith', draft);
    const response = await app.send('GET', '/admin/authoring/hadith');
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.total, 1);
    const row = body.rows[0];
    assert.equal(row.reviewStatus, 'draft');
    assert.equal(row.licenceStatus, 'unverified');
    assert.equal(row.createdBy.fullName, 'Sakinah Admin');
    assert.equal(row.position, 7);
    assert.equal(row.parent.en, 'Sahih al-Bukhari');
    assert.equal(row.fields.textAr, draft.textAr);
  } finally {
    await app.close();
  }
});
