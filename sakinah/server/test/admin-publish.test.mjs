/**
 * The publish endpoint, with an in-memory data layer.
 *
 * The first test is the regression: a verse id arrives in the URL as a string,
 * and asking Prisma for `ayahId: "8"` on an Int column throws, which used to
 * surface as a 500 with no explanation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession, COOKIE_NAME } from '../src/lib/session.js';

const SECRET = 'test-secret';
const ADMIN = {
  id: 'user-admin',
  email: 'admin@example.com',
  status: 'active',
  deletedAt: null,
  roles: [
    {
      role: {
        permissions: [{ permission: { key: 'content:publish' } }, { permission: { key: 'content:review' } }],
      },
    },
  ],
};

function makeDb(licences) {
  const calls = { findMany: [], update: [] };
  return {
    calls,
    user: { findUnique: async () => ({ ...ADMIN }) },
    contentLicense: {
      findMany: async (args) => {
        calls.findMany.push(args);
        return licences;
      },
    },
    ayah: {
      update: async (args) => {
        calls.update.push(args);
        return { id: args.where.id, publishedAt: new Date() };
      },
    },
    auditLog: { create: async ({ data }) => data },
  };
}

async function boot(db) {
  const app = createApp({ db, config: { sessionSecret: SECRET, secureCookies: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const cookie = `${COOKIE_NAME}=${signSession({ userId: ADMIN.id, tokenId: 'token-1' }, SECRET)}`;
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    cookie,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('publishing a verse asks for its licence by number, not by string', async () => {
  const db = makeDb([{ id: 'lic-1', status: 'cleared' }]);
  const app = await boot(db);
  try {
    const response = await fetch(`${app.base}/admin/content/ayah/8/publish`, {
      method: 'POST',
      headers: { cookie: app.cookie },
    });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).published, true);
    assert.equal(db.calls.findMany[0].where.ayahId, 8);
    assert.equal(typeof db.calls.findMany[0].where.ayahId, 'number');
    assert.equal(db.calls.update[0].where.id, 8);
  } finally {
    await app.close();
  }
});

test('publishing content whose licence is not cleared is refused with 409', async () => {
  const db = makeDb([{ id: 'lic-1', status: 'unverified' }]);
  const app = await boot(db);
  try {
    const response = await fetch(`${app.base}/admin/content/ayah/8/publish`, {
      method: 'POST',
      headers: { cookie: app.cookie },
    });
    assert.equal(response.status, 409);
    assert.equal((await response.json()).error.code, 'licence_not_cleared');
    assert.equal(db.calls.update.length, 0);
  } finally {
    await app.close();
  }
});

test('a verse id that is not a number is a 400, not a crash', async () => {
  const db = makeDb([{ id: 'lic-1', status: 'cleared' }]);
  const app = await boot(db);
  try {
    const response = await fetch(`${app.base}/admin/content/ayah/not-a-number/publish`, {
      method: 'POST',
      headers: { cookie: app.cookie },
    });
    assert.equal(response.status, 400);
  } finally {
    await app.close();
  }
});
