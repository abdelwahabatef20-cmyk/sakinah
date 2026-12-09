/**
 * Cross-origin access: only the configured app origin may send the session
 * cookie, and a preflight from anywhere else gets no permission at all.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const APP_ORIGIN = 'http://127.0.0.1:4173';

async function boot() {
  const app = createApp({
    db: {},
    config: { sessionSecret: 'test-secret', secureCookies: false, appOrigin: APP_ORIGIN },
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}

test('a preflight from the app origin is allowed, with credentials', async () => {
  const app = await boot();
  try {
    const response = await fetch(`${app.base}/auth/login`, {
      method: 'OPTIONS',
      headers: { origin: APP_ORIGIN, 'access-control-request-method': 'POST' },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), APP_ORIGIN);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    assert.match(response.headers.get('access-control-allow-methods'), /POST/);
  } finally {
    await app.close();
  }
});

test('another origin gets no permission header', async () => {
  const app = await boot();
  try {
    const response = await fetch(`${app.base}/health`, { headers: { origin: 'https://evil.example' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  } finally {
    await app.close();
  }
});
