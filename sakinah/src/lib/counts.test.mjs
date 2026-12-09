import test from 'node:test';
import assert from 'node:assert/strict';

import { counted, pluralForm } from './counts.js';

test('Arabic takes its own noun form for every band of numbers', () => {
  assert.equal(counted(0, 'pages', 'ar'), 'لا صفحات');
  assert.equal(counted(1, 'pages', 'ar'), 'صفحة واحدة');
  assert.equal(counted(2, 'pages', 'ar'), 'صفحتان');
  assert.equal(counted(3, 'pages', 'ar'), '٣ صفحات');
  assert.equal(counted(10, 'pages', 'ar'), '١٠ صفحات');
  assert.equal(counted(11, 'pages', 'ar'), '١١ صفحة');
  assert.equal(counted(20, 'pages', 'ar'), '٢٠ صفحة');
  assert.equal(counted(100, 'pages', 'ar'), '١٠٠ صفحة');
});

test('the band follows the last two digits, not the whole number', () => {
  assert.equal(pluralForm(103, 'ar'), 'few');
  assert.equal(pluralForm(111, 'ar'), 'many');
  assert.equal(pluralForm(200, 'ar'), 'many');
  assert.equal(pluralForm(102, 'ar'), 'many');
  assert.equal(pluralForm(2, 'ar'), 'two');
  assert.equal(pluralForm(1, 'ar'), 'one');
  assert.equal(pluralForm(0, 'ar'), 'zero');
});

test('English only tells one from the rest', () => {
  assert.equal(counted(0, 'pages', 'en'), '0 pages');
  assert.equal(counted(1, 'pages', 'en'), '1 page');
  assert.equal(counted(2, 'pages', 'en'), '2 pages');
  assert.equal(counted(21, 'ayahs', 'en'), '21 verses');
});

test('a counted noun is a whole phrase, so callers never glue a number to a noun', () => {
  assert.equal(counted(2, 'participants', 'ar'), 'مشاركان');
  assert.equal(counted(5, 'participants', 'ar'), '٥ مشاركين');
  assert.equal(counted(14, 'participants', 'ar'), '١٤ مشاركًا');
  assert.equal(counted(3, 'juz', 'ar'), '٣ أجزاء');
  assert.equal(counted(1, 'hadiths', 'en'), '1 hadith');
});

test('an unknown unit falls back to the plain number, never a guessed noun', () => {
  assert.equal(counted(7, 'kilometres', 'ar'), '٧');
  assert.equal(counted(7, 'kilometres', 'en'), '7');
});

test('a negative or broken count is treated as its size', () => {
  assert.equal(counted(-3, 'pages', 'ar'), '٣ صفحات');
  assert.equal(counted('12', 'pages', 'ar'), '١٢ صفحة');
  assert.equal(counted(null, 'pages', 'ar'), 'لا صفحات');
});
