/**
 * The normaliser has two implementations: JavaScript here and PL/pgSQL in
 * migration 0003. A query that works in one and not the other is a silent bug,
 * so this pins the shared definition and checks the SQL pattern against it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalise, matchTerms, STRIPPED_RANGES, LETTER_MAP,
  SQL_STRIP_PATTERN, SQL_FROM, SQL_TO,
} from '../src/lib/arabic.js';

const toRegExp = (pattern) => new RegExp(
  pattern.replace(/\\u([0-9A-Fa-f]{4})/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16))),
);

test('the SQL pattern strips exactly the ranges the JS normaliser strips', () => {
  const sqlPattern = toRegExp(SQL_STRIP_PATTERN);
  for (const [from, to] of STRIPPED_RANGES) {
    for (let code = from; code <= to; code += 1) {
      assert.ok(sqlPattern.test(String.fromCodePoint(code)), `U+${code.toString(16)} should be stripped by SQL`);
    }
  }
  for (const code of [0x0621, 0x0627, 0x063f, 0x0660, 0x0661]) {
    assert.equal(sqlPattern.test(String.fromCodePoint(code)), false, `U+${code.toString(16)} must survive`);
  }
});

test('the SQL translate() folds exactly the letters the JS normaliser folds', () => {
  assert.equal(SQL_FROM, LETTER_MAP.map(([from]) => from).join(''));
  assert.equal(SQL_TO, LETTER_MAP.map(([, to]) => to).join(''));
});

test('every code point in the stripped ranges disappears', () => {
  for (const [from, to] of STRIPPED_RANGES) {
    for (let code = from; code <= to; code += 1) {
      assert.equal(normalise(`ب${String.fromCodePoint(code)}م`), 'بم', `U+${code.toString(16)}`);
    }
  }
});

test('alef wasla, hamza forms, alef maqsura and ta marbuta fold to plain letters', () => {
  assert.equal(normalise('ٱلرَّحْمَٰنِ'), 'الرحمن');
  assert.equal(normalise('أَحَد'), 'احد');
  assert.equal(normalise('إِبْرَاهِيم'), 'ابراهيم');
  assert.equal(normalise('آمَنُوا'), 'امنوا');
  assert.equal(normalise('هُدًى'), 'هدي');
  assert.equal(normalise('صَلَاة'), 'صلاه');
});

test('a query typed without diacritics matches text written with them', () => {
  const verse = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  assert.ok(normalise(verse).includes(normalise('الرحمن')));
  assert.ok(normalise(verse).includes(normalise('بسم')));
  assert.equal(normalise('الرحمن'), normalise('ٱلرَّحْمَٰنِ'));
});

test('Latin text lowercases and whitespace collapses', () => {
  assert.equal(normalise('  Al-Mulk   The  Sovereignty '), 'al-mulk the sovereignty');
  assert.deepEqual(matchTerms('  الرحمن   الرحيم '), ['الرحمن', 'الرحيم']);
  assert.deepEqual(matchTerms('   '), []);
  assert.equal(normalise(null), '');
});
