/**
 * Unit tests for the parts of the API that carry the rules: the publishing
 * gate, licence transitions, password policy, sessions and tokens.
 * These need no database.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isCleared, isPublishable, assertPublishable, clearedOnly, canTransition } from '../src/lib/license.js';
import { passwordProblems } from '../src/lib/password.js';
import { signSession, readSession } from '../src/lib/session.js';
import { sha256, safeEqual, randomCode } from '../src/lib/tokens.js';

const cleared = { status: 'cleared' };
const unverified = { status: 'unverified' };

test('a licence is cleared only when its status says cleared', () => {
  assert.equal(isCleared(cleared), true);
  assert.equal(isCleared(unverified), false);
  assert.equal(isCleared(null), false);
});

test('content with no licence row is not publishable', () => {
  assert.equal(isPublishable([]), false);
  assert.equal(isPublishable(null), false);
});

test('content is publishable only when every attached licence is cleared', () => {
  assert.equal(isPublishable([cleared]), true);
  assert.equal(isPublishable([cleared, unverified]), false);
});

test('the publish guard refuses unlicensed content with a named error', () => {
  assert.throws(() => assertPublishable([], 'ayah 8'), (error) => {
    assert.equal(error.code, 'LICENCE_NOT_CLEARED');
    assert.match(error.message, /ayah 8/);
    return true;
  });
  assert.doesNotThrow(() => assertPublishable([cleared], 'ayah 1'));
});

test('public reads carry the gate in their where clause', () => {
  assert.deepEqual(clearedOnly(), { publishedAt: { not: null }, licenses: { some: { status: 'cleared' } } });
});

test('licence transitions follow the approved lifecycle', () => {
  assert.equal(canTransition('unverified', 'cleared'), true);
  assert.equal(canTransition('unverified', 'rejected'), true);
  assert.equal(canTransition('cleared', 'rejected'), true);
  assert.equal(canTransition('cleared', 'unverified'), false);
  assert.equal(canTransition('rejected', 'cleared'), false);
});

test('password policy rejects weak passwords', () => {
  assert.deepEqual(passwordProblems('Abcdefg1'), []);
  assert.ok(passwordProblems('short1').length > 0);
  assert.ok(passwordProblems('allletters').some((problem) => problem.includes('number')));
  assert.ok(passwordProblems('12345678').some((problem) => problem.includes('letter')));
});

test('a signed session round-trips and a tampered one does not', () => {
  const secret = 'test-secret';
  const cookie = signSession({ userId: 'u1', tokenId: 't1' }, secret);
  const decoded = readSession(cookie, secret);
  assert.equal(decoded.uid, 'u1');
  assert.equal(decoded.sid, 't1');
  assert.equal(readSession(cookie, 'other-secret'), null);
  assert.equal(readSession(cookie.slice(0, -2) + 'xx', secret), null);
  assert.equal(readSession('not-a-cookie', secret), null);
});

test('an expired session is rejected', () => {
  const secret = 'test-secret';
  const cookie = signSession({ userId: 'u1', tokenId: 't1' }, secret, Date.now() - 40 * 24 * 60 * 60 * 1000);
  assert.equal(readSession(cookie, secret), null);
});

test('tokens hash deterministically and codes are six digits', () => {
  assert.equal(sha256('abc'), sha256('abc'));
  assert.notEqual(sha256('abc'), sha256('abd'));
  assert.equal(safeEqual('a', 'a'), true);
  assert.equal(safeEqual('a', 'b'), false);
  assert.match(randomCode(), /^\d{6}$/);
});
