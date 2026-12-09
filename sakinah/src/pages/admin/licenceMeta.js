/**
 * What a licence row points at, in one place.
 *
 * The API speaks in content types (QURAN_AYAH, HADITH, ...) and the publish
 * endpoint speaks in short names (ayah, hadith, ...), so both the label and the
 * id live here rather than being re-derived on every screen.
 */
export const CONTENT = {
  QURAN_AYAH: { ar: 'آية', en: 'Verse', publishType: 'ayah', idField: 'ayahId' },
  HADITH: { ar: 'حديث', en: 'Hadith', publishType: 'hadith', idField: 'hadithId' },
  TAFSIR_ENTRY: { ar: 'تفسير', en: 'Tafsir', publishType: 'tafsir', idField: 'tafsirEntryId' },
  MEDIA: { ar: 'صورة', en: 'Image', publishType: 'media', idField: 'mediaId' },
  RECITATION: { ar: 'تلاوة', en: 'Recitation', publishType: 'recitation', idField: 'recitationId' },
  ZIKR: { ar: 'ذكر', en: 'Zikr', publishType: 'zikr', idField: 'zikrId' },
};

export const contentLabel = (type, lang) => CONTENT[type]?.[lang] ?? type;

export const contentId = (licence) => {
  const entry = CONTENT[licence?.contentType];
  return entry ? licence[entry.idField] : null;
};

export const publishType = (type) => CONTENT[type]?.publishType ?? null;

export const STATUS_TONE = {
  cleared: 'text-brand border-brand/40 bg-brand/5',
  unverified: 'text-gold border-gold/40 bg-gold-soft',
  rejected: 'text-danger border-danger/40 bg-danger/5',
};

/**
 * Licence names that we wrote, as opposed to names the source uses.
 *
 * "Repository licence, provenance unresolved" is our description of a state, not
 * a quotation, so it has an Arabic form. Anything that is the source's own
 * wording or a standard identifier (Tanzil terms, CC BY-SA 4.0, CC0) is left
 * exactly as the source wrote it: translating a licence is how you end up
 * claiming permission nobody gave.
 */
const WRITTEN_NAMES = {
  'Repository licence, provenance unresolved': { ar: 'ترخيص المستودع، المصدر غير موثَّق' },
  'Unverified import': { ar: 'استيراد غير متحقَّق' },
  'Public domain': { ar: 'ملك عام' },
};

export const licenceNameLabel = (name, lang) => {
  if (!name) return '—';
  const written = WRITTEN_NAMES[name];
  if (!written) return name;
  return lang === 'ar' ? written.ar : name;
};
