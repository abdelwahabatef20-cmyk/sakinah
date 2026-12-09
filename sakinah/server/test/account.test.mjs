/**
 * Account settings: a reader changing their own name and password.
 *
 * The password change is the part that matters: it must require the current
 * password, refuse a weak replacement, and leave an audit row. A wrong current
 * password must not touch the stored hash at all.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession, COOKIE_NAME } from '../src/lib/session.js';
import { hashPassword, verifyPassword } from '../src/lib/password.js';

const SECRET = 'test-secret';

function makeDb(passwordHash) {
  const user = {
    id: 'user-1',
    fullName: 'Old Name',
    email: 'reader@example.com',
    emailVerifiedAt: new Date(),
    status: 'active',
    deletedAt: null,
    language: 'ar',
    theme: 'light',
    readerFontSize: 26,
    passwordHash,
  };
  const audits = [];
  const db = {
    user: {
      findUnique: async () => ({ ...user, roles: [] }),
      update: async ({ data }) => {
        Object.assign(user, data);
        return { ...user };
      },
    },
    auditLog: {
      create: async ({ data }) => {
        audits.push(data);
        return { id: `audit-${audits.length}`, ...data };
      },
    },
  };
  return { user, audits, db };
}

async function boot(store) {
  const app = createApp({ db: store.db, config: { sessionSecret: SECRET, secureCookies: false } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cookie = `${COOKIE_NAME}=${signSession({ userId: 'user-1', tokenId: 'token-1' }, SECRET)}`;
  const send = (method, path, body) => fetch(base + path, {
    method,
    headers: { cookie, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    close: () => new Promise((resolve) => server.close(resolve)),
    patch: (path, body) => send('PATCH', path, body),
    post: (path, body) => send('POST', path, body),
  };
}

test('a reader can change their own name, and the change is logged', async () => {
  const store = makeDb(await hashPassword('Sakinah123'));
  const app = await boot(store);
  try {
    const response = await app.patch('/auth/me', { fullName: 'New Name' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.fullName, 'New Name');
    assert.equal(store.user.fullName, 'New Name');
    const audit = store.audits.find((entry) => entry.action === 'user.profile_updated');
    assert.ok(audit, 'the rename is in the audit log');
    assert.equal(audit.before.fullName, 'Old Name');
    assert.equal(audit.after.fullName, 'New Name');
  } finally {
    await app.close();
  }
});

test('a name that is too short is refused, and nothing changes', async () => {
  const store = makeDb(await hashPassword('Sakinah123'));
  const app = await boot(store);
  try {
    const response = await app.patch('/auth/me', { fullName: 'A' });
    assert.equal(response.status, 400);
    assert.equal(store.user.fullName, 'Old Name');
  } finally {
    await app.close();
  }
});

test('changing a password needs the current one', async () => {
  const original = await hashPassword('Sakinah123');
  const store = makeDb(original);
  const app = await boot(store);
  try {
    const wrong = await app.post('/auth/change-password', { currentPassword: 'nope', newPassword: 'Another123' });
    assert.equal(wrong.status, 400);
    const body = await wrong.json();
    assert.equal(body.error.details.field, 'currentPassword');
    assert.equal(store.user.passwordHash, original, 'the stored hash is untouched');
    assert.equal(store.audits.length, 0);
  } finally {
    await app.close();
  }
});

test('a valid change replaces the hash and is logged', async () => {
  const store = makeDb(await hashPassword('Sakinah123'));
  const app = await boot(store);
  try {
    const response = await app.post('/auth/change-password', { currentPassword: 'Sakinah123', newPassword: 'Another123' });
    assert.equal(response.status, 200);
    assert.equal(await verifyPassword('Another123', store.user.passwordHash), true);
    assert.equal(await verifyPassword('Sakinah123', store.user.passwordHash), false);
    const audit = store.audits.find((entry) => entry.action === 'user.password_changed');
    assert.ok(audit, 'the change is in the audit log');
  } finally {
    await app.close();
  }
});

test('a weak or unchanged password is refused', async () => {
  const store = makeDb(await hashPassword('Sakinah123'));
  const app = await boot(store);
  try {
    const weak = await app.post('/auth/change-password', { currentPassword: 'Sakinah123', newPassword: 'short' });
    assert.equal(weak.status, 400);
    assert.match((await weak.json()).error.message, /Password needs/);

    const same = await app.post('/auth/change-password', { currentPassword: 'Sakinah123', newPassword: 'Sakinah123' });
    assert.equal(same.status, 400);
    assert.equal(store.audits.length, 0);
  } finally {
    await app.close();
  }
});
