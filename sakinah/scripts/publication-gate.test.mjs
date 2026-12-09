import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  GATED_DIRECTORIES,
  isPublished,
  stripTranslation,
  withheldDirectories,
} from './publication-gate.mjs';

test('a flag is off unless it is exactly true', () => {
  assert.equal(isPublished({}, 'HADITH_PUBLISHED'), false);
  assert.equal(isPublished({ HADITH_PUBLISHED: 'false' }, 'HADITH_PUBLISHED'), false);
  assert.equal(isPublished({ HADITH_PUBLISHED: 'TRUE' }, 'HADITH_PUBLISHED'), true);
  assert.equal(isPublished({ HADITH_PUBLISHED: 'true' }, 'HADITH_PUBLISHED'), true);
});

test('every gated collection is withheld from a build with no flags', () => {
  assert.deepEqual(withheldDirectories({}), GATED_DIRECTORIES.map((gate) => gate.dir));
  assert.deepEqual(withheldDirectories({ HADITH_PUBLISHED: 'true' }), [
    'data/tafsir',
    'data/azkar',
  ]);
});

test('the translation is removed from a surah file and nothing else is touched', () => {
  const surah = {
    number: 1,
    ayahs: [
      { numberInSurah: 1, text: 'بِسْمِ ٱللَّهِ', translation: 'In the name of Allah' },
      { numberInSurah: 2, text: 'ٱلْحَمْدُ لِلَّهِ' },
    ],
  };

  assert.equal(stripTranslation(surah), 1);
  assert.equal('translation' in surah.ayahs[0], false);
  assert.equal(surah.ayahs[0].text, 'بِسْمِ ٱللَّهِ');
  assert.equal(surah.ayahs[1].text, 'ٱلْحَمْدُ لِلَّهِ');
  assert.equal(surah.number, 1);
});

test('the translation is removed from the verse of the day list', () => {
  const verses = [
    { surahNumber: 2, ayahNumber: 286, text: 'لَا يُكَلِّفُ', translation: 'Allah does not' },
    { surahNumber: 13, ayahNumber: 28, text: 'ٱلَّذِينَ ءَامَنُ' },
  ];

  assert.equal(stripTranslation(verses), 1);
  assert.equal('translation' in verses[0], false);
  assert.equal(verses[0].surahNumber, 2);
});
