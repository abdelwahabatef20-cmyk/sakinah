/**
 * The rules a search query and a line of text are matched by.
 *
 * The app searches the datasets it already carries, so these rules are the
 * whole of the search: they run over every ayah, hadith, commentary and zikr in
 * the bundle, on a phone, and still have to be forgiving enough that a reader
 * who types the modern spelling finds the Uthmani text.
 */

/** Arabic-Indic digits, so "سورة ١٨" and "سورة 18" are the same query. */
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const EXTENDED_ARABIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/**
 * Reduces text to what a reader means, not how it is written.
 *
 * - The Uthmani script writes some long a's as a superscript alef over a waw
 *   (الصلوٰة); the modern spelling writes the alef out (الصلاة). Turning the
 *   mark back into its letter is what lets one find the other.
 * - Tashkeel, waqf marks and the small ornamental letters are dropped, and the
 *   alef, yeh, ta-marbuta and hamza variants are unified.
 */
export function normalizeForSearch(input) {
    return String(input ?? '')
        .replace(/\u0648\u0670/g, 'ا')
        .replace(/\u064A\u0670/g, 'ى')
        .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u06E5\u06E6\u06E9\u06DD\u06DE\u0640]/g, '')
        .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673\u0675]/g, 'ا')
        .replace(/\u0649/g, 'ي')
        .replace(/\u0624/g, 'و')
        .replace(/\u0626/g, 'ي')
        .replace(/\u0629/g, 'ه')
        .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06F0))
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

/** The words of a query, normalised, without repeats and without empties. */
export function searchTokens(query) {
    const normalised = normalizeForSearch(query);
    if (!normalised) return [];
    return [...new Set(normalised.split(' ').filter(Boolean))];
}

/**
 * The search matches every word at once: all of them have to appear in the
 * text. One word of a two-word query is not a weaker match, it is a different
 * query, and the screen says so under the box.
 */
export function matchesAllTokens(normalisedText, tokens) {
    if (!tokens.length) return false;
    return tokens.every((token) => normalisedText.includes(token));
}

/**
 * The part of a long text worth showing in a result.
 *
 * A hadith can run to a few thousand characters, and a result card is not the
 * place for all of it: this keeps whole words around the first match, so the
 * word the reader typed is in the card and nothing is cut mid-word.
 */
export function snippet(text, tokens, max = 320) {
    const source = String(text ?? '').trim();
    if (source.length <= max) return source;

    const words = [];
    const pattern = /\S+/g;
    let match;
    while ((match = pattern.exec(source))) {
        words.push({ start: match.index, end: match.index + match[0].length, text: normalizeForSearch(match[0]) });
    }
    if (!words.length) return source.slice(0, max);

    let hit = words.findIndex((word) => tokens.some((token) => word.text.includes(token)));
    if (hit < 0) hit = 0;

    let from = hit;
    let to = hit;
    for (;;) {
        const back = from > 0 && words[to].end - words[from - 1].start <= max;
        const forward = to < words.length - 1 && words[to + 1].end - words[from].start <= max;
        if (!back && !forward) break;
        // Grow forward first, then back, so the match stays near the start.
        if (forward && (!back || to - hit <= hit - from)) to += 1;
        else from -= 1;
    }

    const start = words[from].start;
    const end = words[to].end;
    return `${start > 0 ? '… ' : ''}${source.slice(start, end)}${end < source.length ? ' …' : ''}`;
}
