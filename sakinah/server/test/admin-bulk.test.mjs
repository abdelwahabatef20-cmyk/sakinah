/**
 * The bulk licence endpoint.
 *
 * What matters here is not the happy path alone: a batch has to apply the same
 * gate as a single transition, leave unreachable rows alone, and say which rows
 * it skipped and why. The audit trail must have one row per licence, not one
 * row per batch.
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
  roles: [{ role: { permissions: keys.map((key) => ({ permission: { key } })) } }],
});

function makeDb(seed) {
  const rows = seed.map((row) => ({ ...row }));
  const calls = { update: [], audits: [], findMany: [] };
  return {
    rows,
    calls,
    user: { findUnique: async () => ({ ...CURRENT }) },
    contentLicense: {
      findMany: async ({ where }) => {
        calls.findMany.push(where);
        return rows.filter((row) => where.id.in.includes(row.id)).map((row) => ({ ...row }));
      },
      update: async ({ where, data }) => {
        calls.update.push({ where, data });
        const row = rows.find((item) => item.id === where.id);
        Object.assign(row, data);
        return { ...row };
      },
    },
    $transaction: async (operations) => Promise.all(operations),
    auditLog: {
      create: async ({ data }) => {
        calls.audits.push(data);
        return data;
      },
    },
  };
}

let CURRENT = userWith('licence:verify', 'content:review');

async function boot(db) {
  const app = createApp({ db, config: { sessionSecret: SECRET, secureCookies: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const cookie = `${COOKIE_NAME}=${signSession({ userId: 'user-admin', tokenId: 'token-1' }, SECRET)}`;
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    cookie,
    close: () => new Promise((resolve) => server.close(resolve)),
    post: (body) => fetch(`http://127.0.0.1:${server.address().port}/admin/licenses/bulk`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

test('a bulk clear moves every reachable row and names the rows it left alone', async () => {
  CURRENT = userWith('licence:verify', 'content:review');
  const db = makeDb([
    { id: 'lic-a', status: 'unverified', licenseUrl: 'https://example.org/terms' },
    { id: 'lic-b', status: 'unverified', permissionRef: null, licenseUrl: null },
    { id: 'lic-c', status: 'cleared', licenseUrl: 'https://example.org/terms' },
  ]);
  const app = await boot(db);
  try {
    const response = await app.post({ ids: ['lic-a', 'lic-b', 'lic-c', 'lic-gone'], status: 'cleared', permissionRef: 'letter-2026-01' });
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.requested, 4);
    assert.equal(body.changed, 2);
    assert.deepEqual(body.changedIds.sort(), ['lic-a', 'lic-b']);
    assert.equal(body.skipped.length, 2);
    const byId = Object.fromEntries(body.skipped.map((item) => [item.id, item]));
    assert.equal(byId['lic-c'].reason, 'transition');
    assert.equal(byId['lic-gone'].reason, 'not_found');

    // The rows that moved carry the batch evidence and the reviewer's id.
    for (const call of db.calls.update) {
      assert.equal(call.data.status, 'cleared');
      assert.equal(call.data.permissionRef, 'letter-2026-01');
      assert.equal(call.data.verifiedById, 'user-admin');
      assert.ok(call.data.verifiedAt instanceof Date);
    }

    // One audit row per licence, all carrying the batch id.
    assert.equal(db.calls.audits.length, 2);
    for (const entry of db.calls.audits) {
      assert.equal(entry.action, 'license.transition');
      assert.equal(entry.entity, 'content_license');
      assert.equal(entry.after.via, 'bulk');
      assert.equal(entry.after.batch, body.batch);
    }
  } finally {
    await app.close();
  }
});

test('a batch with no evidence anywhere clears nothing and says why per row', async () => {
  CURRENT = userWith('licence:verify');
  const db = makeDb([
    { id: 'lic-a', status: 'unverified', permissionRef: null, licenseUrl: null },
    { id: 'lic-b', status: 'unverified', permissionRef: null, licenseUrl: null },
  ]);
  const app = await boot(db);
  try {
    const response = await app.post({ ids: ['lic-a', 'lic-b'], status: 'cleared' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.changed, 0);
    assert.deepEqual(body.skipped.map((item) => item.reason), ['no_terms', 'no_terms']);
    assert.equal(db.calls.update.length, 0);
    assert.equal(db.calls.audits.length, 0);
    // Nothing was cleared, so no licence row was left in a cleared state.
    assert.ok(db.rows.every((row) => row.status === 'unverified'));
  } finally {
    await app.close();
  }
});

test('bulk clearing needs the licence:verify permission', async () => {
  CURRENT = userWith('content:review');
  const db = makeDb([{ id: 'lic-a', status: 'unverified', licenseUrl: 'https://example.org/terms' }]);
  const app = await boot(db);
  try {
    const response = await app.post({ ids: ['lic-a'], status: 'cleared', permissionRef: 'letter-2026-01' });
    assert.equal(response.status, 403);
    assert.equal(db.calls.update.length, 0);
  } finally {
    await app.close();
  }
});

test('an empty id list is a 400, not a no-op that looks like success', async () => {
  CURRENT = userWith('licence:verify');
  const db = makeDb([]);
  const app = await boot(db);
  try {
    const response = await app.post({ ids: [], status: 'cleared', permissionRef: 'x' });
    assert.equal(response.status, 400);
  } finally {
    await app.close();
  }
});
