/**
 * Counted nouns, in both languages.
 *
 * Arabic changes the noun with the number: one page, two pages, three to ten
 * pages, eleven pages, a hundred pages. English only tells one from the rest.
 * Every screen that puts a noun next to a number asks this, so a count never
 * reads "٢٠ صفحات" where Arabic wants "٢٠ صفحة", and a zero never reads as a
 * bare dot.
 */
import { formatNumber } from './format.js';

const FORMS = {
  pages: {
    ar: { zero: 'لا صفحات', one: 'صفحة واحدة', two: 'صفحتان', few: 'صفحات', many: 'صفحة' },
    en: { one: 'page', other: 'pages' },
  },
  juz: {
    ar: { zero: 'لا أجزاء', one: 'جزء واحد', two: 'جزءان', few: 'أجزاء', many: 'جزءًا' },
    en: { one: 'juz', other: 'juz' },
  },
  score: {
    ar: { zero: 'لا نقاط', one: 'نقطة واحدة', two: 'نقطتان', few: 'نقاط', many: 'نقطة' },
    en: { one: 'point', other: 'points' },
  },
  participants: {
    ar: { zero: 'لا مشاركين', one: 'مشارك واحد', two: 'مشاركان', few: 'مشاركين', many: 'مشاركًا' },
    en: { one: 'participant', other: 'participants' },
  },
  entries: {
    ar: { zero: 'لا أعمال', one: 'عمل واحد', two: 'عملان', few: 'أعمال', many: 'عملًا' },
    en: { one: 'entry', other: 'entries' },
  },
  surahs: {
    ar: { zero: 'لا سور', one: 'سورة واحدة', two: 'سورتان', few: 'سور', many: 'سورة' },
    en: { one: 'surah', other: 'surahs' },
  },
  ayahs: {
    ar: { zero: 'لا آيات', one: 'آية واحدة', two: 'آيتان', few: 'آيات', many: 'آية' },
    en: { one: 'verse', other: 'verses' },
  },
  hadiths: {
    ar: { zero: 'لا أحاديث', one: 'حديث واحد', two: 'حديثان', few: 'أحاديث', many: 'حديثًا' },
    en: { one: 'hadith', other: 'hadiths' },
  },
  books: {
    ar: { zero: 'لا كتب', one: 'كتاب واحد', two: 'كتابان', few: 'كتب', many: 'كتابًا' },
    en: { one: 'book', other: 'books' },
  },
  images: {
    ar: { zero: 'لا صور', one: 'صورة واحدة', two: 'صورتان', few: 'صور', many: 'صورة' },
    en: { one: 'image', other: 'images' },
  },
  people: {
    ar: { zero: 'لا أحد', one: 'شخص واحد', two: 'شخصان', few: 'أشخاص', many: 'شخصًا' },
    en: { one: 'person', other: 'people' },
  },
  records: {
    ar: { zero: 'لا سجلات', one: 'سجل واحد', two: 'سجلان', few: 'سجلات', many: 'سجلًا' },
    en: { one: 'record', other: 'records' },
  },
  sources: {
    ar: { zero: 'لا مصادر', one: 'مصدر واحد', two: 'مصدران', few: 'مصادر', many: 'مصدرًا' },
    en: { one: 'source', other: 'sources' },
  },
  licences: {
    ar: { zero: 'لا تراخيص', one: 'ترخيص واحد', two: 'ترخيصان', few: 'تراخيص', many: 'ترخيصًا' },
    en: { one: 'licence', other: 'licences' },
  },
};

/**
 * Which form a number takes: Arabic looks at the last two digits, English only
 * tells one from the rest. Zero, one and two have their own Arabic words, so
 * they never carry a numeral.
 */
export function pluralForm(count, lang) {
  const n = Math.abs(Math.trunc(Number(count) || 0));
  if (lang !== 'ar') return n === 1 ? 'one' : 'other';
  if (n === 0) return 'zero';
  if (n === 1) return 'one';
  if (n === 2) return 'two';
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return 'few';
  return 'many';
}

/**
 * A number with its noun: `٢٠ صفحة`, `٣ صفحات`, `صفحتان`, `20 pages`, `1 page`.
 * An unknown unit falls back to the plain number rather than a wrong noun.
 */
export function counted(count, unit, lang) {
  const n = Math.abs(Math.trunc(Number(count) || 0));
  const forms = FORMS[unit];
  if (!forms) return formatNumber(n, lang);
  const form = pluralForm(n, lang);
  if (lang === 'ar') {
    const word = forms.ar[form] ?? forms.ar.many;
    if (form === 'zero' || form === 'one' || form === 'two') return word;
    return formatNumber(n, lang) + ' ' + word;
  }
  const word = form === 'one' ? forms.en.one : forms.en.other;
  return formatNumber(n, lang) + ' ' + word;
}

export const COUNTED_UNITS = Object.keys(FORMS);
