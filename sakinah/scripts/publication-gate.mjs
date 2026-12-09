/**
 * What the static bundle is allowed to carry.
 *
 * The licence gate lives in the database and in the API, but the app also
 * ships content as plain JSON under public/data, and any static host serves
 * those files to anyone who asks. Content the gate has not cleared therefore
 * has to be kept out of the build itself, not hidden in the UI.
 *
 * Every flag is off unless it is set to "true", so a build made without a
 * deliberate decision publishes nothing that needs a licence. Turning a flag
 * on is the same decision as clearing that licence, which is Flex's call.
 */

export const TRANSLATION_FLAG = 'TRANSLATION_PUBLISHED';

/** Directories under public/ that stay out of the build until their flag is on. */
export const GATED_DIRECTORIES = [
  { flag: 'HADITH_PUBLISHED', dir: 'data/hadith', label: 'hadith' },
  { flag: 'TAFSIR_PUBLISHED', dir: 'data/tafsir', label: 'tafsir' },
  { flag: 'AZKAR_PUBLISHED', dir: 'data/azkar', label: 'azkar' },
];

export function isPublished(env, flag) {
  return String(env?.[flag] ?? '').trim().toLowerCase() === 'true';
}

/**
 * Drops the English translation from a surah file (`{ ayahs: [...] }`) or from
 * the verse list (`[...]`). Arabic text is untouched. Returns the row count it
 * changed, so callers can report what they withheld.
 */
export function stripTranslation(json) {
  let removed = 0;
  const strip = (row) => {
    if (row && typeof row === 'object' && 'translation' in row) {
      delete row.translation;
      removed += 1;
    }
  };
  if (Array.isArray(json)) json.forEach(strip);
  else if (Array.isArray(json?.ayahs)) json.ayahs.forEach(strip);
  return removed;
}

/** Directory paths (relative to public/ and dist/) that must not ship. */
export function withheldDirectories(env) {
  return GATED_DIRECTORIES.filter((gate) => !isPublished(env, gate.flag)).map((gate) => gate.dir);
}
