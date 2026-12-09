/**
 * HTTP contract tests.
 *
 * The app is booted for real and driven over HTTP, but with an in-memory
 * database double instead of PostgreSQL (this environment has no Postgres
 * server). That covers routing, validation, cookies, the auth requirement and
 * the gate in the content read. Database behaviour itself is NOT covered here;
 * see README.md for the commands that run the same suite against Postgres.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

function makeDb() {
  const users = [];
  const verifyTokens = [];
  const refreshTokens = [];
  const bookmarks = [];
  const audit = [];
  const ayahs = [
    { id: 1, surahId: 1, numberInSurah: 1, textUthmani: 'بِسْمِ ٱللَّهِ', publishedAt: new Date(), licenses: [{ status: 'cleared' }] },
    { id: 8, surahId: 2, numberInSurah: 1, textUthmani: 'الٓمٓ', publishedAt: null, licenses: [{ status: 'unverified' }] },
  ];
  const matches = (row, where) => {
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.publishedAt?.not === null && row.publishedAt === null) return false;
    if (where.licenses?.some?.status && !row.licenses.some((l) => l.status === where.licenses.some.status)) return false;
    return true;
  };
  let seq = 0;
  const id = () => `id-${++seq}`;

  return {
    _users: users,
    _bookmarks: bookmarks,
    _audit: audit,
    _ayahs: ayahs,
    $transaction: (ops) => Promise.all(ops),
    user: {
      findUnique: async ({ where, include }) => {
        const user = users.find((u) => (where.id ? u.id === where.id : u.email === where.email));
        if (!user) return null;
        return include?.roles ? { ...user, roles: [] } : user;
      },
      create: async ({ data }) => {
        const user = { id: id(), emailVerifiedAt: null, status: 'active', deletedAt: null, language: 'ar', theme: 'light', readerFontSize: 26, ...data };
        users.push(user);
        return user;
      },
      update: async ({ where, data }) => {
        const user = users.find((u) => u.id === where.id);
        Object.assign(user, data);
        return user;
      },
    },
    emailVerificationToken: {
      create: async ({ data }) => { const row = { id: id(), usedAt: null, ...data }; verifyTokens.push(row); return row; },
      findFirst: async ({ where }) => verifyTokens.find((t) => t.userId === where.userId && !t.usedAt) ?? null,
      update: async ({ where, data }) => { const row = verifyTokens.find((t) => t.id === where.id); Object.assign(row, data); return row; },
    },
    refreshToken: {
      create: async ({ data }) => { const row = { id: id(), ...data }; refreshTokens.push(row); return row; },
      updateMany: async () => ({ count: 0 }),
    },
    auditLog: { create: async ({ data }) => { audit.push(data); return data; } },
    bookmark: {
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; bookmarks.push(row); return row; },
      findMany: async ({ where }) => bookmarks.filter((b) => b.userId === where.userId),
    },
    ayah: {
      findUnique: async ({ where }) => ayahs.find((a) => a.id === where.id) ?? null,
      findFirst: async ({ where }) => ayahs.find((a) => matches(a, where)) ?? null,
    },
    surah: { findUnique: async () => null },
  };
}

async function boot() {
  const db = makeDb();
  const app = createApp({ db, config: { sessionSecret: 'test-secret', secureCookies: false, exposeDevCodes: true } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { db, base, close: () => new Promise((resolve) => server.close(resolve)) };
}

const post = (base, path, body, cookie) => fetch(base + path, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
  body: JSON.stringify(body),
});

test('health, unknown route and validation errors have the documented shape', async () => {
  const app = await boot();
  try {
    const health = await fetch(app.base + '/health');
    assert.equal(health.status, 200);
    assert.equal((await health.json()).status, 'ok');

    const missing = await fetch(app.base + '/nope');
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'not_found');

    const invalid = await post(app.base, '/auth/register', { email: 'not-an-email' });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error.code, 'validation_failed');

    const weak = await post(app.base, '/auth/register', { fullName: 'Test User', email: 'a@b.co', password: 'short' });
    assert.equal(weak.status, 400);
    assert.match((await weak.json()).error.message, /Password needs/);
  } finally {
    await app.close();
  }
});

test('register, verify, sign in, then bookmark: the whole flow over HTTP', async () => {
  const app = await boot();
  try {
    const register = await post(app.base, '/auth/register', { fullName: 'Abdullah', email: 'abdullah@example.com', password: 'Sakinah123' });
    assert.equal(register.status, 201);
    const registered = await register.json();
    assert.equal(registered.emailVerified, false);
    assert.match(registered.devVerificationCode, /^\d{6}$/);

    const early = await post(app.base, '/auth/login', { email: 'abdullah@example.com', password: 'Sakinah123' });
    assert.equal(early.status, 403);
    assert.match((await early.json()).error.message, /Verify your email/);

    const wrong = await post(app.base, '/auth/verify-email', { email: 'abdullah@example.com', code: '000000' });
    assert.equal(wrong.status, 400);

    const verify = await post(app.base, '/auth/verify-email', { email: 'abdullah@example.com', code: registered.devVerificationCode });
    assert.equal(verify.status, 200);

    const login = await post(app.base, '/auth/login', { email: 'abdullah@example.com', password: 'Sakinah123' });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.match(cookie, /^sakinah_session=/);

    const me = await fetch(app.base + '/auth/me', { headers: { cookie } });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).email, 'abdullah@example.com');

    const created = await post(app.base, '/users/me/bookmarks', { ayahId: 1, name: 'Morning' }, cookie);
    assert.equal(created.status, 201);

    const list = await fetch(app.base + '/users/me/bookmarks', { headers: { cookie } });
    const body = await list.json();
    assert.equal(body.count, 1);
    assert.equal(body.bookmarks[0].name, 'Morning');

    assert.ok(app.db._audit.some((entry) => entry.action === 'user.login'));
    assert.ok(app.db._audit.some((entry) => entry.action === 'bookmark.create'));
  } finally {
    await app.close();
  }
});

test('the content read refuses an unlicensed verse and serves a cleared one', async () => {
  const app = await boot();
  try {
    const cleared = await fetch(app.base + '/quran/ayahs/1');
    assert.equal(cleared.status, 200);
    assert.equal((await cleared.json()).id, 1);

    const blocked = await fetch(app.base + '/quran/ayahs/8');
    assert.equal(blocked.status, 404);
    assert.equal((await blocked.json()).error.code, 'not_found');
  } finally {
    await app.close();
  }
});

test('private routes require a session', async () => {
  const app = await boot();
  try {
    for (const path of ['/users/me', '/users/me/bookmarks']) {
      const response = await fetch(app.base + path);
      assert.equal(response.status, 401, path);
      assert.equal((await response.json()).error.code, 'unauthorized');
    }

    // Asking who is signed in is a question a signed-out visitor may ask: the
    // answer is nobody, not an error, so the browser console stays quiet.
    const anonymous = await fetch(app.base + '/auth/me');
    assert.equal(anonymous.status, 200);
    assert.equal(await anonymous.json(), null);
  } finally {
    await app.close();
  }
});
