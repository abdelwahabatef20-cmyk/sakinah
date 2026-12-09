/**
 * Number formatting per language: Arabic interfaces use Arabic-Indic digits
 * (٢٥٥), English uses Latin digits (255). Dates use the same locale.
 */
export function formatNumber(value, lang) {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(value);
}
/** `4:32` / `٤:٣٢` for a media position in seconds. */
/**
 * A date the reader cannot misread.
 *
 * The month is written out in both languages, so 09/12 is never September in
 * one place and December in another. The Arabic form uses Arabic-Indic digits
 * through the ar-EG locale, the English one uses the day-month-year order the
 * rest of the site reads in.
 */
export function formatDate(value, lang) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDuration(totalSeconds, lang) {
    if (!Number.isFinite(totalSeconds) || totalSeconds < 0)
        totalSeconds = 0;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const pad = (n) => String(n).padStart(2, '0');
    return formatNumber(minutes, lang) + ':' + formatNumber(Number(pad(seconds)), lang).padStart(2, '٠');
}
/** The canonical key used for favourites and deep links: `2:255`. */
export function ayahKey(surah, ayah) {
    return `${surah}:${ayah}`;
}
