/**
 * Arabic names for the hadith books (chapters) in the bundled dataset.
 *
 * The source dataset labels every book in English, even in its Arabic
 * edition, so an Arabic interface would otherwise print "The Book of Faith"
 * inside an Arabic sentence. This map covers the books that ship today and is
 * hand-checked; it must be extended and reviewed by the religious content
 * reviewer as collections are added (Phase 1 document, 9.2).
 */
export const SECTION_NAMES_AR = {
  Revelation: 'بدء الوحي',
  Belief: 'الإيمان',
  Knowledge: 'العلم',
  'The Book of Faith': 'كتاب الإيمان',
  'The Book of Purification': 'كتاب الطهارة',
  'The Book of Menstruation': 'كتاب الحيض',
  'Purification (Kitab Al-Taharah)': 'كتاب الطهارة',
  'Prayer (Kitab Al-Salat)': 'كتاب الصلاة',
  "The Book Of The Prayer For Rain (Kitab al-Istisqa')": 'كتاب الاستسقاء',
  'The Book on Purification': 'كتاب الطهارة',
  'The Book on Salat (Prayer)': 'كتاب الصلاة',
  'The Book on Al-Witr': 'كتاب الوتر',
  'The Book of Water': 'كتاب المياه',
  'The Book of Menstruation and Istihadah': 'كتاب الحيض والاستحاضة',
  'The Book of Purification and its Sunnah': 'كتاب الطهارة وسننها',
  'The Book of the Prayer': 'كتاب الصلاة',
  'The Book of the Adhan and the Sunnah Regarding It': 'كتاب الأذان والسنة فيه',
  'Forty Hadith of an-Nawawi': 'الأربعون النووية',
  'Forty Hadith Qudsi': 'الأحاديث القدسية الأربعون',
};

/** Arabic book name when we have one, otherwise the source label. */
export function sectionNameAr(name) {
  return SECTION_NAMES_AR[name] ?? name;
}
