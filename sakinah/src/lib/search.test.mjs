import test from 'node:test';
import assert from 'node:assert/strict';

import { matchesAllTokens, normalizeForSearch, searchTokens, snippet } from './search.js';

test('the modern spelling finds the Uthmani one', () => {
  // الصلاة is written ٱلصَّلَوٰة in the Uthmani script: the long a sits over a waw.
  assert.equal(normalizeForSearch('ٱلصَّلَوٰةَ'), normalizeForSearch('الصلاة'));
  assert.equal(normalizeForSearch('ٱلزَّكَوٰةَ'), normalizeForSearch('الزكاة'));
  assert.equal(normalizeForSearch('ٱلْحَيَوٰةِ'), normalizeForSearch('الحياة'));
});

test('tashkeel and the letter variants do not decide a match', () => {
  assert.equal(normalizeForSearch('البَقَرَةِ'), 'البقره');
  assert.equal(normalizeForSearch('ٱلْفَاتِحَة'), 'الفاتحه');
  assert.equal(normalizeForSearch('إبراهيم'), normalizeForSearch('ابراهيم'));
  assert.equal(normalizeForSearch('موسى'), normalizeForSearch('موسي'));
  assert.equal(normalizeForSearch('يُؤْمِنُونَ'), 'يومنون');
});

test('waqf marks and the small ornamental letters are not part of a word', () => {
  assert.equal(normalizeForSearch('عَلِيمٌ ۚ حَكِيمٌ'), 'عليم حكيم');
  assert.equal(normalizeForSearch('بِسْمِ ٱللَّهِ'), 'بسم الله');
});

test('digits read the same in both numeral systems', () => {
  assert.deepEqual(searchTokens('سورة ١٨'), ['سوره', '18']);
  assert.deepEqual(searchTokens('سورة ۱۸'), ['سوره', '18']);
});

test('every word of the query has to appear', () => {
  const text = normalizeForSearch('وَيُقِيمُونَ ٱلصَّلَوٰةَ وَيُؤْتُونَ ٱلزَّكَوٰةَ');
  assert.equal(matchesAllTokens(text, searchTokens('الصلاة الزكاة')), true);
  assert.equal(matchesAllTokens(text, searchTokens('الصلاة الحج')), false);
});

test('an empty query matches nothing rather than everything', () => {
  assert.deepEqual(searchTokens('   '), []);
  assert.equal(matchesAllTokens(normalizeForSearch('شيء'), []), false);
});

test('a long text is cut to whole words around the match', () => {
  const words = Array.from({ length: 200 }, (_, index) => `كلمة${index}`);
  words[150] = 'الصلاة';
  const cut = snippet(words.join(' '), searchTokens('الصلاة'), 120);
  assert.ok(cut.includes('الصلاة'), 'the matched word stays in the snippet');
  assert.ok(cut.length <= 140, `snippet stays near the limit, got ${cut.length}`);
  assert.ok(cut.startsWith('…'), 'a cut at the start says so');
  assert.ok(!cut.includes('كلمة1 '), 'words outside the window are dropped');
});

test('a short text is shown whole', () => {
  assert.equal(snippet('بِسْمِ ٱللَّهِ', searchTokens('الله')), 'بِسْمِ ٱللَّهِ');
});
