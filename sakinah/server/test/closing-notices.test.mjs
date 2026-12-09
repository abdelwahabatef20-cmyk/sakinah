/**
 * FR-10-03: the closing-soon sweep.
 *
 * Two things decide whether this is safe to put on a timer: it must only speak
 * about competitions that are open and about to close, and running it twice
 * must not tell the same reader the same thing again.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { sendClosingNotices } from '../src/lib/closing-notices.js';

const HOUR = 60 * 60 * 1000;
const NOW = new Date('2026-12-09T09:00:00Z');

function makeDb(competitions) {
  const written = [];
  return {
    written,
    competition: {
      findMany: async ({ where }) => competitions
        .filter((row) => row.status === where.status)
        .filter((row) => row.endsAt > where.endsAt.gt && row.endsAt <= where.endsAt.lte)
        .map((row) => ({ ...row, registrations: row.registrations ?? [] })),
    },
    notification: {
      createMany: async ({ data, skipDuplicates }) => {
        const fresh = data.filter((row) => !skipDuplicates || !written.some((seen) => seen.dedupeKey === row.dedupeKey));
        written.push(...fresh);
        return { count: fresh.length };
      },
    },
  };
}

test('a competition closing inside the window reaches every registered reader once', async () => {
  const db = makeDb([
    { id: 'c1', slug: 'ramadan', titleAr: 'مسابقة رمضان', titleEn: 'Ramadan', status: 'running', endsAt: new Date(NOW.getTime() + 6 * HOUR), registrations: [{ userId: 'u1' }, { userId: 'u2' }] },
  ]);

  const first = await sendClosingNotices(db, { now: NOW });
  assert.equal(first.written, 2);
  assert.deepEqual(db.written.map((row) => row.dedupeKey).sort(), ['competition-closing:c1:u1', 'competition-closing:c1:u2']);
  assert.match(db.written[0].titleAr, /مسابقة رمضان/);
  assert.match(db.written[0].bodyAr, /6 ساعة/);

  // The same sweep an hour later must write nothing for the same readers.
  const second = await sendClosingNotices(db, { now: new Date(NOW.getTime() + HOUR) });
  assert.equal(second.written, 0);
  assert.equal(db.written.length, 2);
});

test('competitions outside the window, closed, or with nobody registered are left alone', async () => {
  const db = makeDb([
    { id: 'far', slug: 'far', titleAr: 'بعيدة', titleEn: 'Far', status: 'running', endsAt: new Date(NOW.getTime() + 72 * HOUR), registrations: [{ userId: 'u1' }] },
    { id: 'over', slug: 'over', titleAr: 'منتهية', titleEn: 'Over', status: 'closed', endsAt: new Date(NOW.getTime() + 2 * HOUR), registrations: [{ userId: 'u1' }] },
    { id: 'empty', slug: 'empty', titleAr: 'فارغة', titleEn: 'Empty', status: 'running', endsAt: new Date(NOW.getTime() + 3 * HOUR), registrations: [] },
  ]);

  const summary = await sendClosingNotices(db, { now: NOW });
  assert.equal(summary.considered, 1, 'only the open competition inside the window is considered');
  assert.equal(summary.written, 0);
  assert.equal(db.written.length, 0);
});
