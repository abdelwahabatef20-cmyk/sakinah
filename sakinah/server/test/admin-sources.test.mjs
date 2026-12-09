/**
 * Source-level licence decisions.
 *
 * The screen exists because "3,447 rows" is not the decision in front of a
 * reviewer. These tests hold the two things that make the short version safe:
 * rows are grouped by the source they actually came from, and a source decision
 * applies the same transition and evidence rules as a single row.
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

function match(row, where) {
  if (typeof where.status === 'string' && row.status !== where.status) return false;
  if (where.status?.not && row.status === where.status.not) return false;
  if (where.sourceName !== undefined && row.sourceName !== where.sourceName) return false;
  if ('sourceUrl' in where && (row.sourceUrl ?? null) !== (where.sourceUrl ?? null)) return false;
  return true;
}

let CURRENT = userWith('licence:read', 'licence:verify');

function makeDb(seed) {
  const rows = seed.map((row) => ({ ...row }));
  const calls = { updates: [], audits: [] };
  return {
    rows,
    calls,
    user: { findUnique: async () => ({ ...CURRENT }) },
    contentLicense: {
      count: async ({ where }) => rows.filter((row) => match(row, where)).length,
      findMany: async ({ where }) => rows.filter((row) => match(row, where)),
      updateMany: async ({ where, data }) => {
        calls.updates.push({ where, data });
        let count = 0;
        for (const row of rows) {
          if (!where.id.in.includes(row.id)) continue;
          Object.assign(row, data);
          count += 1;
        }
        return { count };
      },
    },
    auditLog: {
      create: async ({ data }) => {
        calls.audits.push(data);
        return { id: `audit-${calls.audits.length}`, ...data };
      },
    },
  };
}

async function boot(db) {
  const app = createApp({ db, config: { sessionSecret: SECRET, secureCookies: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cookie = `${COOKIE_NAME}=${signSession({ userId: 'user-admin', tokenId: 'token-1' }, SECRET)}`;
  return {
    base,
    cookie,
    close: () => new Promise((resolve) => server.close(resolve)),
    get: (path) => fetch(base + path, { headers: { cookie } }),
    post: (path, body) => fetch(base + path, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

const hadithRow = (id, extra = {}) => ({
  id,
  status: 'unverified',
  contentType: 'HADITH',
  sourceName: 'hadith-api (fawazahmed0)',
  sourceUrl: 'https://github.com/fawazahmed0/hadith-api',
  licenseName: 'Repository licence, provenance unresolved',
  licenseUrl: null,
  permissionRef: null,
  termsSummary: 'The mirror is permissive, the data is not.',
  ...extra,
});

const ayahRow = (id, extra = {}) => ({
  id,
  status: 'unverified',
  contentType: 'QURAN_AYAH',
  sourceName: 'Al Quran Cloud (quran-uthmani)',
  sourceUrl: 'https://alquran.cloud/api',
  licenseName: 'Tanzil terms',
  licenseUrl: 'https://tanzil.net/docs/terms',
  permissionRef: null,
  termsSummary: 'Attribution required; text must not be modified.',
  ...extra,
});

test('the source list counts rows per source, not per row', async () => {
  CURRENT = userWith('licence:read');
  const db = makeDb([
    hadithRow('h1'), hadithRow('h2'), hadithRow('h3'),
    ayahRow('a1'),
    hadithRow('h9', { status: 'cleared' }),
  ]);
  const app = await boot(db);
  try {
    const response = await app.get('/admin/licenses/sources');
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.status, 'unverified');
    assert.equal(body.count, 2, 'two sources are waiting, not five rows');
    assert.equal(body.totalRows, 4);
    // Largest first: the decision that unblocks the most content leads.
    assert.equal(body.sources[0].sourceName, 'hadith-api (fawazahmed0)');
    assert.equal(body.sources[0].rows, 3);
    assert.deepEqual(body.sources[0].types, [{ type: 'HADITH', rows: 3, labels: [] }]);
    assert.equal(body.sources[1].rows, 1);
    assert.equal(body.sources[0].hasEvidence, false);
    assert.equal(body.sources[1].hasEvidence, true);
  } finally {
    await app.close();
  }
});

test('one decision clears every row from the source and leaves a trail that reads both ways', async () => {
  CURRENT = userWith('licence:read', 'licence:verify');
  const db = makeDb([hadithRow('h1'), hadithRow('h2'), hadithRow('h3')]);
  const app = await boot(db);
  try {
    const response = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'hadith-api (fawazahmed0)',
      sourceUrl: 'https://github.com/fawazahmed0/hadith-api',
      status: 'cleared',
      permissionRef: 'letter-2026-02',
    });
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.requested, 3);
    assert.equal(body.changed, 3);
    assert.deepEqual(body.skipped, []);
    assert.ok(db.rows.every((row) => row.status === 'cleared'));
    assert.ok(db.rows.every((row) => row.permissionRef === 'letter-2026-02'));
    assert.ok(db.rows.every((row) => row.verifiedById === 'user-admin'));

    // One source-level row, then one row per licence: the reviewer's question
    // ("who cleared this source") and the per-item question both have answers.
    const source = db.calls.audits.find((entry) => entry.action === 'license.source_decision');
    assert.ok(source, 'a source-level audit row exists');
    assert.equal(source.entity, 'license_source');
    assert.equal(source.actorId, 'user-admin');
    assert.equal(source.before.rows, 3);
    assert.equal(source.after.status, 'cleared');
    assert.equal(source.after.rows, 3);
    assert.equal(source.after.permissionRef, 'letter-2026-02');

    const perRow = db.calls.audits.filter((entry) => entry.action === 'license.transition');
    assert.equal(perRow.length, 3);
    for (const entry of perRow) {
      assert.equal(entry.after.via, 'source');
      assert.equal(entry.entity, 'content_license');
    }
  } finally {
    await app.close();
  }
});

test('a source with no evidence cannot be cleared, and says so per row', async () => {
  CURRENT = userWith('licence:verify');
  const db = makeDb([hadithRow('h1'), hadithRow('h2')]);
  const app = await boot(db);
  try {
    const response = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'hadith-api (fawazahmed0)',
      sourceUrl: 'https://github.com/fawazahmed0/hadith-api',
      status: 'cleared',
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.changed, 0);
    assert.deepEqual(body.skipped.map((item) => item.reason), ['no_terms', 'no_terms']);
    assert.equal(db.calls.updates.length, 0);
    assert.ok(db.rows.every((row) => row.status === 'unverified'));
  } finally {
    await app.close();
  }
});

test('a source decision leaves rows that already carry their own verdict alone', async () => {
  CURRENT = userWith('licence:verify');
  const db = makeDb([
    ayahRow('a1'),
    ayahRow('a2', { status: 'rejected' }),
    ayahRow('a3', { status: 'cleared' }),
  ]);
  const app = await boot(db);
  try {
    const response = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'Al Quran Cloud (quran-uthmani)',
      sourceUrl: 'https://alquran.cloud/api',
      status: 'cleared',
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.changed, 1, 'only the row that was waiting moves');
    assert.equal(body.untouched, 2, 'two rows already had a verdict of their own');
    assert.deepEqual(body.skipped, []);
    assert.equal(db.rows.find((row) => row.id === 'a2').status, 'rejected');
    assert.equal(db.rows.find((row) => row.id === 'a3').status, 'cleared');
  } finally {
    await app.close();
  }
});

test('a source decision can be undone inside the approved lifecycle', async () => {
  CURRENT = userWith('licence:verify');
  // Clearing is undone by rejecting the source, then sending it back to
  // unverified: the approved lifecycle has no cleared -> unverified step, and
  // the gate is not loosened for the convenience of one screen.
  const db = makeDb([ayahRow('a1', { status: 'cleared' }), ayahRow('a2', { status: 'cleared' })]);
  const app = await boot(db);
  try {
    const reject = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'Al Quran Cloud (quran-uthmani)',
      sourceUrl: 'https://alquran.cloud/api',
      fromStatus: 'cleared',
      status: 'rejected',
      reason: 'terms changed',
    });
    assert.equal(reject.status, 200);
    assert.equal((await reject.json()).changed, 2);
    assert.ok(db.rows.every((row) => row.status === 'rejected'));

    const reopen = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'Al Quran Cloud (quran-uthmani)',
      sourceUrl: 'https://alquran.cloud/api',
      fromStatus: 'rejected',
      status: 'unverified',
    });
    assert.equal(reopen.status, 200);
    assert.equal((await reopen.json()).changed, 2);
    assert.ok(db.rows.every((row) => row.status === 'unverified'));

    const source = db.calls.audits.find((entry) => entry.action === 'license.source_decision');
    assert.equal(source.after.reason, 'terms changed');
  } finally {
    await app.close();
  }
});

test('the source list needs licence:read and the decision needs licence:verify', async () => {
  CURRENT = userWith('content:review');
  const db = makeDb([hadithRow('h1')]);
  const app = await boot(db);
  try {
    const list = await app.get('/admin/licenses/sources');
    assert.equal(list.status, 403);
    const decide = await app.post('/admin/licenses/sources/decision', {
      sourceName: 'hadith-api (fawazahmed0)',
      status: 'cleared',
      permissionRef: 'x',
    });
    assert.equal(decide.status, 403);
    assert.equal(db.calls.updates.length, 0);
  } finally {
    await app.close();
  }
});
