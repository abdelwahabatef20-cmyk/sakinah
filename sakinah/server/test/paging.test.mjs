/**
 * Paging arithmetic.
 *
 * Off-by-one in a pager shows a page that does not exist, so the numbers are
 * checked here rather than discovered on a screen: a nonsense value falls back
 * instead of throwing, and the size is clamped.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PAGE_SIZE, pageMeta, paging } from '../src/lib/paging.js';

test('a page turns into a skip and a take', () => {
  assert.deepEqual(paging({ page: '3', pageSize: '25' }), { page: 3, pageSize: 25, skip: 50, take: 25 });
  assert.deepEqual(paging({}), { page: 1, pageSize: 50, skip: 0, take: 50 });
});

test('nonsense falls back and the size is clamped', () => {
  assert.equal(paging({ page: 'abc' }).page, 1);
  assert.equal(paging({ page: '0' }).page, 1);
  assert.equal(paging({ page: '-4' }).page, 1);
  assert.equal(paging({ pageSize: '5000' }).pageSize, MAX_PAGE_SIZE);
  assert.equal(paging({ pageSize: '0' }).pageSize, 50);
});

test('the meta says how many pages there are, and there is always one', () => {
  assert.deepEqual(pageMeta(0, { page: 1, pageSize: 50 }), { page: 1, pageSize: 50, total: 0, pages: 1 });
  assert.deepEqual(pageMeta(101, { page: 2, pageSize: 50 }), { page: 2, pageSize: 50, total: 101, pages: 3 });
});
