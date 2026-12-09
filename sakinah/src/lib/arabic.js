/**
 * Normalises Arabic text for search: strips tashkeel (diacritics) and unifies
 * the alef/ya/ta-marbuta variants, so "البقرة" matches "البَقَرَةِ" and
 * "الفاتحة" matches "ٱلْفَاتِحَة".
 */
export function normalizeArabic(input) {
    return input
        .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}
/** True when `haystack` contains `needle`, ignoring Arabic diacritics. */
export function matchesArabic(haystack, needle) {
    const query = normalizeArabic(needle);
    if (!query)
        return true;
    return normalizeArabic(haystack).includes(query);
}
