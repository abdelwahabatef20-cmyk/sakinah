/**
 * Attempt limiting.
 *
 * The window is counted per address and per account, so the tests move a fake
 * clock rather than sleeping, and drive the real HTTP route to prove the refusal
 * arrives as a 429 with a Retry-After the client can read.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createRateLimiter, LIMITS } from '../src/lib/rateLimit.js';

test('a counter allows its limit, refuses the next, and reopens when the window ends', () => {
  let clock = 1_000_000;
  const limiter = createRateLimiter({ windowMs: 60_000, max: 3, now: () => clock });

  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, true);
  const refused = limiter.check('a');
  assert.equal(refused.allowed, false);
  assert.equal(refused.retryAfterMs, 60_000);

  // A different key has its own count.
  assert.equal(limiter.check('b').allowed, true);

  clock += 60_001;
  assert.equal(limiter.check('a').allowed, true, 'the window has passed');
});

test('clear forgets a key, so a correct password ends the run', () => {
  let clock = 1_000_000;
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1, now: () => clock });
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, false);
  limiter.clear('a');
  assert.equal(limiter.check('a').allowed, true);
});

function makeDb() {
  return {
    user: { findUnique: async () => null },
    auditLog: { create: async ({ data }) => data },
  };
}

async function boot() {
  const app = createApp({
    db: makeDb(),
    config: { sessionSecret: 'test-secret', secureCookies: false },
    mail: { send: async () => ({ id: 'test' }) },
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
    post: (path, body) => fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

test('sign-in refuses the eleventh attempt from one address and says how long to wait', async () => {
  const app = await boot();
  try {
    for (let attempt = 1; attempt <= LIMITS.login.max; attempt += 1) {
      const response = await app.post('/auth/login', { email: 'reader@example.com', password: 'wrong-password' });
      assert.equal(response.status, 401, `attempt ${attempt} is a normal refusal`);
    }
    const refused = await app.post('/auth/login', { email: 'reader@example.com', password: 'wrong-password' });
    assert.equal(refused.status, 429);
    const body = await refused.json();
    assert.equal(body.error.code, 'rate_limited');
    assert.ok(Number(refused.headers.get('retry-after')) > 0, 'Retry-After is set');
    assert.ok(body.error.details.retryAfterSeconds > 0);
  } finally {
    await app.close();
  }
});

test('registration counts attempts even when the body is refused for another reason', async () => {
  const app = await boot();
  try {
    for (let attempt = 1; attempt <= LIMITS.register.max; attempt += 1) {
      const response = await app.post('/auth/register', {});
      assert.equal(response.status, 400);
    }
    const refused = await app.post('/auth/register', {});
    assert.equal(refused.status, 429);
    assert.equal((await refused.json()).error.code, 'rate_limited');
  } finally {
    await app.close();
  }
});

test('password reset is limited per address as well', async () => {
  const app = await boot();
  try {
    for (let attempt = 1; attempt <= LIMITS.reset.max; attempt += 1) {
      const response = await app.post('/auth/forgot-password', { email: `reader${attempt}@example.com` });
      assert.equal(response.status, 202);
    }
    const refused = await app.post('/auth/forgot-password', { email: 'another@example.com' });
    assert.equal(refused.status, 429);
  } finally {
    await app.close();
  }
});
