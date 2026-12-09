/**
 * The mail transport and the flows that use it.
 *
 * The Resend test runs against a stub HTTP server, so it proves the request we
 * actually put on the wire without a key or an account. The echo tests prove
 * the wiring: a code that reaches the email is the code that activates the
 * account, and a transport that fails does not lose the account.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { createMailer, resolveMailProvider } from '../src/lib/mail/index.js';
import { createEchoMailer } from '../src/lib/mail/echo.js';
import { createResendMailer } from '../src/lib/mail/resend.js';

const SECRET = 'test-secret';
const PASSWORD = 'Sakinah-pass-2026';

/* ---- transport selection ------------------------------------------------ */

test('the provider comes from the environment, and a key alone means Resend', () => {
  assert.equal(resolveMailProvider({}), 'echo');
  assert.equal(resolveMailProvider({ MAIL_API_KEY: 're_123' }), 'resend');
  assert.equal(resolveMailProvider({ MAIL_API_KEY: 're_123', MAIL_PROVIDER: 'echo' }), 'echo');
  assert.equal(resolveMailProvider({ MAIL_PROVIDER: 'RESEND' }), 'resend');
  assert.throws(() => createMailer({ mailProvider: 'postmark' }), /Unknown mail provider/);
  assert.throws(() => createMailer({ mailProvider: 'resend' }), /MAIL_API_KEY/);
  assert.throws(() => createMailer({ mailProvider: 'resend', mailApiKey: 're_1' }), /MAIL_FROM/);
});

test('the echo transport keeps the message and sends nothing', async () => {
  const mailer = createEchoMailer({ log: { log() {} } });
  const result = await mailer.send({ to: 'a@example.com', subject: 'hi', text: 'body', html: '<p>body</p>' });
  assert.equal(result.provider, 'echo');
  assert.equal(mailer.outbox.length, 1);
  assert.equal(mailer.outbox[0].to, 'a@example.com');
  assert.match(mailer.outbox[0].text, /body/);
});

/* ---- the Resend request, on the wire ------------------------------------ */

function stubResend({ status = 200, body = { id: 're_stub_1' } } = {}) {
  const seen = [];
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, authorization: req.headers.authorization, body: raw ? JSON.parse(raw) : null });
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({
      seen,
      baseUrl: `http://127.0.0.1:${server.address().port}`,
      close: () => new Promise((done) => server.close(done)),
    }));
  });
}

test('the Resend transport posts the documented body and returns the id', async () => {
  const stub = await stubResend();
  try {
    const mailer = createResendMailer({
      apiKey: 're_test_key',
      from: 'SAKINAH <no-reply@sakinah.test>',
      baseUrl: stub.baseUrl,
    });
    const result = await mailer.send({ to: 'reader@example.com', subject: 'رمز', text: '123456', html: '<p>123456</p>' });
    assert.deepEqual(result, { id: 're_stub_1', provider: 'resend' });

    assert.equal(stub.seen.length, 1);
    const request = stub.seen[0];
    assert.equal(request.method, 'POST');
    assert.equal(request.url, '/emails');
    assert.equal(request.authorization, 'Bearer re_test_key');
    assert.deepEqual(request.body, {
      from: 'SAKINAH <no-reply@sakinah.test>',
      to: ['reader@example.com'],
      subject: 'رمز',
      text: '123456',
      html: '<p>123456</p>',
    });
  } finally {
    await stub.close();
  }
});

test('a refusal from Resend becomes an error that carries the reason', async () => {
  const stub = await stubResend({ status: 422, body: { statusCode: 422, name: 'validation_error', message: 'The domain is not verified' } });
  try {
    const mailer = createResendMailer({ apiKey: 're_test_key', from: 'a@b.test', baseUrl: stub.baseUrl });
    await assert.rejects(
      () => mailer.send({ to: 'reader@example.com', subject: 's', text: 't', html: 'h' }),
      /Resend refused the message \(422\): The domain is not verified/,
    );
  } finally {
    await stub.close();
  }
});

/* ---- the auth flows ----------------------------------------------------- */

function makeDb() {
  const users = [];
  const verifyTokens = [];
  const resetTokens = [];
  const audit = [];
  let seq = 0;
  const id = () => `id-${++seq}`;
  return {
    _users: users,
    _verifyTokens: verifyTokens,
    _resetTokens: resetTokens,
    _audit: audit,
    $transaction: (ops) => Promise.all(ops),
    user: {
      findUnique: async ({ where }) => users.find((u) => (where.id ? u.id === where.id : u.email === where.email)) ?? null,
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
      create: async ({ data }) => { const row = { id: id(), usedAt: null, createdAt: new Date(), ...data }; verifyTokens.push(row); return row; },
      findFirst: async ({ where }) => verifyTokens.find((t) => t.userId === where.userId && !t.usedAt) ?? null,
      update: async ({ where, data }) => { const row = verifyTokens.find((t) => t.id === where.id); Object.assign(row, data); return row; },
    },
    passwordResetToken: {
      create: async ({ data }) => { const row = { id: id(), usedAt: null, ...data }; resetTokens.push(row); return row; },
      findUnique: async ({ where }) => resetTokens.find((t) => t.tokenHash === where.tokenHash) ?? null,
      update: async ({ where, data }) => { const row = resetTokens.find((t) => t.id === where.id); Object.assign(row, data); return row; },
    },
    refreshToken: {
      create: async ({ data }) => data,
      updateMany: async () => ({ count: 0 }),
    },
    auditLog: { create: async ({ data }) => { audit.push(data); return data; } },
  };
}

async function boot({ db, mail, config = {} }) {
  const app = createApp({
    db,
    mail,
    config: { sessionSecret: SECRET, secureCookies: false, exposeDevCodes: false, appUrl: 'http://app.test', ...config },
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
    post: (path, body) => fetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

test('registration emails the code that activates the account', async () => {
  const db = makeDb();
  const mailer = createEchoMailer({ log: { log() {} } });
  const app = await boot({ db, mail: mailer });
  try {
    const response = await app.post('/auth/register', { fullName: 'سارة', email: 'Reader@Example.com', password: PASSWORD });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.emailSent, true);
    assert.equal(body.provider, 'echo');
    assert.equal(body.devVerificationCode, undefined, 'a real transport must not echo the code in the response');

    assert.equal(mailer.outbox.length, 1);
    const email = mailer.outbox[0];
    assert.equal(email.to, 'reader@example.com', 'the address is normalised before it is used');
    assert.match(email.subject, /تأكيد/);
    const code = email.text.match(/هو: (\d{6})/)?.[1];
    assert.ok(code, 'the email carries a six-digit code');

    const verified = await app.post('/auth/verify-email', { email: 'reader@example.com', code });
    assert.equal(verified.status, 200);
    assert.equal((await verified.json()).emailVerified, true);
  } finally {
    await app.close();
  }
});

test('a transport that fails keeps the account and says the email did not go', async () => {
  const db = makeDb();
  const broken = {
    provider: 'resend',
    send: async () => { throw new Error('Resend refused the message (422): The domain is not verified'); },
  };
  const app = await boot({ db, mail: broken });
  try {
    const response = await app.post('/auth/register', { fullName: 'Sara', email: 'sara@example.com', password: PASSWORD });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.emailSent, false);
    assert.match(body.message, /could not be emailed/);
    assert.equal(db._users.length, 1, 'the account still exists');
    const failure = db._audit.find((row) => row.action === 'mail.failed');
    assert.ok(failure, 'the failure is in the audit log');
    assert.equal(failure.after.provider, 'resend');
  } finally {
    await app.close();
  }
});

test('forgot-password emails a link to the account and answers the same for an unknown address', async () => {
  const db = makeDb();
  const mailer = createEchoMailer({ log: { log() {} } });
  const app = await boot({ db, mail: mailer });
  try {
    await app.post('/auth/register', { fullName: 'Sara', email: 'sara@example.com', password: PASSWORD });
    mailer.outbox.length = 0;

    const known = await app.post('/auth/forgot-password', { email: 'sara@example.com' });
    assert.equal(known.status, 202);
    assert.equal(mailer.outbox.length, 1);
    const link = mailer.outbox[0].text.match(/http:\/\/app\.test\/reset\?token=\S+/)?.[0];
    assert.ok(link, 'the email carries a reset link built from APP_URL');
    const token = new URL(link).searchParams.get('token');
    assert.ok(token.length >= 20);

    const reset = await app.post('/auth/reset-password', { token, password: 'Another-pass-2026' });
    assert.equal(reset.status, 200);

    mailer.outbox.length = 0;
    const unknown = await app.post('/auth/forgot-password', { email: 'nobody@example.com' });
    assert.equal(unknown.status, 202);
    assert.deepEqual(await unknown.json(), { accepted: true });
    assert.equal(mailer.outbox.length, 0, 'nothing is sent to an address with no account');
  } finally {
    await app.close();
  }
});

test('resend-verification sends a fresh code and hides whether the address exists', async () => {
  const db = makeDb();
  const mailer = createEchoMailer({ log: { log() {} } });
  const app = await boot({ db, mail: mailer });
  try {
    await app.post('/auth/register', { fullName: 'Sara', email: 'sara@example.com', password: PASSWORD });
    const firstCode = mailer.outbox[0].text.match(/هو: (\d{6})/)[1];
    mailer.outbox.length = 0;

    const resent = await app.post('/auth/resend-verification', { email: 'sara@example.com' });
    assert.equal(resent.status, 202);
    assert.equal(mailer.outbox.length, 1);
    const secondCode = mailer.outbox[0].text.match(/هو: (\d{6})/)[1];
    assert.notEqual(secondCode, firstCode);

    const missing = await app.post('/auth/resend-verification', { email: 'nobody@example.com' });
    assert.equal(missing.status, 202);
    assert.deepEqual(await missing.json(), { accepted: true });
    assert.equal(mailer.outbox.length, 1);
  } finally {
    await app.close();
  }
});
