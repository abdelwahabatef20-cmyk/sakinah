/**
 * FR-12: one search over everything a reader can actually read.
 *
 * The route builds its own SQL, so these tests stub $queryRaw and assert the
 * contract the screen depends on: four groups always come back, a group says
 * whether its collection is published at all, and the gate sits inside the same
 * statement as the search. The behaviour of that gate against real rows is
 * proved separately on the live database; here the SQL text is checked so a
 * later edit cannot quietly drop it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const ROW = {
  id: 7,
  surahId: 2,
  numberInSurah: 45,
  textUthmani: 'وَٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ',
  surahNameAr: 'البقرة',
  surahNameEn: 'Al-Baqarah',
  rank: 0.9,
};

function makeDb({ available = { quran: true, hadith: false, tafsir: false, azkar: false }, azkarRows = [] } = {}) {
  const calls = [];
  return {
    calls,
    $queryRaw: async (query) => {
      const sql = query?.sql ?? String(query);
      const values = query?.values ?? [];
      calls.push({ sql, values });
      if (sql.includes('EXISTS (SELECT 1 FROM ayahs a WHERE')) return [available];
      if (sql.includes('JOIN surahs')) return [ROW];
      if (sql.includes('FROM hadiths h')) return [];
      if (sql.includes('FROM tafsir_entries t')) return [];
      if (sql.includes('FROM zikrs z')) return azkarRows;
      throw new Error('unexpected query: ' + sql.slice(0, 80));
    },
  };
}

async function boot(options) {
  const db = makeDb(options);
  const app = createApp({ db, config: { sessionSecret: 'test-secret', secureCookies: false, exposeDevCodes: true } });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { db, base, close: () => new Promise((resolve) => server.close(resolve)) };
}

test('search answers with four groups and says which collections are published', async () => {
  const app = await boot();
  try {
    const response = await fetch(app.base + '/search?q=' + encodeURIComponent('الصلاة'));
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.query, 'الصلاة');
    assert.deepEqual(body.groups.map((group) => group.key), ['quran', 'hadith', 'tafsir', 'azkar']);
    assert.equal(body.total, 1);

    const [quran, hadith] = body.groups;
    assert.equal(quran.available, true);
    assert.equal(quran.results.length, 1);
    assert.equal(quran.results[0].link, '/quran/2');
    assert.match(quran.results[0].title, /سورة البقرة/);
    assert.match(quran.results[0].titleEn, /Al-Baqarah · verse 45/);

    // Not published is a different answer from no match, and the screen shows
    // them differently, so the flag has to travel with the group.
    assert.equal(hadith.available, false);
    assert.deepEqual(hadith.results, []);
  } finally {
    await app.close();
  }
});

test('a published collection with no match is available but empty', async () => {
  const app = await boot({ available: { quran: true, hadith: true, tafsir: false, azkar: false } });
  try {
    const body = await (await fetch(app.base + '/search?q=' + encodeURIComponent('الصلاة'))).json();
    const hadith = body.groups.find((group) => group.key === 'hadith');
    assert.equal(hadith.available, true);
    assert.deepEqual(hadith.results, []);
  } finally {
    await app.close();
  }
});

test('the gate is in the same statement as the search, for every group', async () => {
  const app = await boot();
  try {
    await fetch(app.base + '/search?q=' + encodeURIComponent('الصلاة'));
    const content = app.db.calls.filter((call) => !call.sql.includes('EXISTS (SELECT 1 FROM ayahs a WHERE'));
    assert.equal(content.length, 4);
    for (const call of content) {
      assert.match(call.sql, /published_at IS NOT NULL/, 'published only');
      assert.match(call.sql, /FROM content_licenses cl/, 'licence checked in the same query');
      assert.match(call.sql, /cl\.status = 'cleared'/);
    }
  } finally {
    await app.close();
  }
});

test('the Uthmani spelling is tried as well as the typed one', async () => {
  const app = await boot();
  try {
    await fetch(app.base + '/search?q=' + encodeURIComponent('الصلاة'));
    const quran = app.db.calls.find((call) => call.sql.includes('JOIN surahs'));
    assert.ok(quran.values.includes('الصلاه'), 'the normalised typed form');
    assert.ok(quran.values.includes('الصلوه'), 'the Uthmani form the mushaf actually stores');
  } finally {
    await app.close();
  }
});

test('a query shorter than two characters is refused rather than answered with everything', async () => {
  const app = await boot();
  try {
    const response = await fetch(app.base + '/search?q=' + encodeURIComponent('ا'));
    assert.equal(response.status, 400);
    assert.equal(app.db.calls.length, 0, 'nothing is queried');
    const empty = await fetch(app.base + '/search');
    assert.equal(empty.status, 400);
  } finally {
    await app.close();
  }
});
