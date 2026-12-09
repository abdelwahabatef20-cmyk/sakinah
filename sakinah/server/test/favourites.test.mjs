/**
 * Favourites over HTTP, with an in-memory data layer.
 *
 * The four typed tables are exercised through the routes that expose them:
 * add, add again (idempotent), list with counts, merge, delete, and the type
 * guard. A real database is not needed to prove the routing and the contract;
 * the foreign keys themselves are the schema's job.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession, COOKIE_NAME } from '../src/lib/session.js';

const SECRET = 'test-secret';
const USER = { id: 'user-1', fullName: 'Abdullah', email: 'abdullah@example.com', status: 'active', deletedAt: null, emailVerifiedAt: new Date() };

function table() {
  const rows = [];
  let seq = 0;
  return {
    rows,
    findFirst: async ({ where }) => rows.find((row) => Object.entries(where).every(([key, value]) => row[key] === value)) ?? null,
    findMany: async ({ where }) => rows.filter((row) => Object.entries(where).every(([key, value]) => row[key] === value)),
    create: async ({ data }) => {
      const row = { id: `fav-${++seq}`, createdAt: new Date(), ...data };
      rows.push(row);
      return row;
    },
    delete: async ({ where }) => {
      const index = rows.findIndex((row) => row.id === where.id);
      const [row] = rows.splice(index, 1);
      return row;
    },
  };
}

function makeDb() {
  return {
    user: { findUnique: async ({ where }) => (where.id === USER.id ? { ...USER, roles: [] } : null) },
    auditLog: { create: async ({ data }) => data },
    favoriteAyah: table(),
    favoriteHadith: table(),
    favoriteZikr: table(),
    favoriteMedia: table(),
  };
}

async function boot() {
  const db = makeDb();
  const app = createApp({ db, config: { sessionSecret: SECRET, secureCookies: false, exposeDevCodes: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cookie = `${COOKIE_NAME}=${signSession({ userId: USER.id, tokenId: 'token-1' }, SECRET)}`;
  return { db, base, cookie, close: () => new Promise((resolve) => server.close(resolve)) };
}

const send = (app, method, path, body) => fetch(app.base + path, {
  method,
  headers: { 'content-type': 'application/json', cookie: app.cookie },
  body: body === undefined ? undefined : JSON.stringify(body),
});

test('add a favourite, add it again, and the second call is not a duplicate', async () => {
  const app = await boot();
  try {
    const first = await send(app, 'POST', '/users/me/favourites/ayah', { id: 1 });
    assert.equal(first.status, 201);
    assert.equal((await first.json()).created, true);

    const second = await send(app, 'POST', '/users/me/favourites/ayah', { id: 1 });
    assert.equal(second.status, 200);
    assert.equal((await second.json()).created, false);
    assert.equal(app.db.favoriteAyah.rows.length, 1);
  } finally {
    await app.close();
  }
});

test('the list reports a count per type and only this user rows', async () => {
  const app = await boot();
  try {
    await send(app, 'POST', '/users/me/favourites/ayah', { id: 1 });
    await send(app, 'POST', '/users/me/favourites/ayah', { id: 2 });
    await send(app, 'POST', '/users/me/favourites/hadith', { id: 'hadith-7' });

    const response = await send(app, 'GET', '/users/me/favourites');
    const body = await response.json();
    assert.equal(body.counts.ayah, 2);
    assert.equal(body.counts.hadith, 1);
    assert.equal(body.counts.zikr, 0);
    assert.equal(body.favourites.ayah[0].userId, USER.id);
  } finally {
    await app.close();
  }
});

test('merge reports added, already and skipped, and survives a bad type', async () => {
  const app = await boot();
  try {
    await send(app, 'POST', '/users/me/favourites/ayah', { id: 1 });
    const merged = await send(app, 'POST', '/users/me/favourites/merge', {
      items: [
        { type: 'ayah', id: 1 },
        { type: 'ayah', id: 3 },
        { type: 'media', id: 'mosques-01' },
      ],
    });
    assert.equal(merged.status, 200);
    const body = await merged.json();
    assert.equal(body.added, 2);
    assert.equal(body.already, 1);
    assert.equal(body.skipped.length, 0);

    const bad = await send(app, 'POST', '/users/me/favourites/merge', { items: [{ type: 'nope', id: 1 }] });
    assert.equal(bad.status, 400);
  } finally {
    await app.close();
  }
});

test('delete removes the favourite, and deleting a missing one is a 404', async () => {
  const app = await boot();
  try {
    await send(app, 'POST', '/users/me/favourites/ayah', { id: 5 });
    const removed = await send(app, 'DELETE', '/users/me/favourites/ayah/5');
    assert.equal(removed.status, 200);
    assert.equal(app.db.favoriteAyah.rows.length, 0);

    const again = await send(app, 'DELETE', '/users/me/favourites/ayah/5');
    assert.equal(again.status, 404);
  } finally {
    await app.close();
  }
});

test('an unknown favourite type is rejected, not silently ignored', async () => {
  const app = await boot();
  try {
    const response = await send(app, 'POST', '/users/me/favourites/surah', { id: 1 });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error.message, /Unknown favourite type/);
  } finally {
    await app.close();
  }
});
