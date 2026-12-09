/**
 * One Arabic normaliser, used by the API and mirrored by the SQL function in
 * migration 0003. The two must strip the same characters or a query that works
 * in one place fails in the other, so both are defined here.
 *
 * Why: Quranic text carries full tashkeel and uses alef wasla (U+0671) where a
 * user types a bare alef. A plain substring match fails on the most ordinary
 * query, which is what happened the first time I searched the bundled data.
 */

/** Code points removed entirely: harakat, superscript alef, tatweel. */
export const STRIPPED_RANGES = [
  [0x064b, 0x065f], // fathatan .. sukun, including shadda and the tanwin forms
  [0x0670, 0x0670], // superscript (dagger) alef
  [0x0640, 0x0640], // tatweel
];

/** Letters folded to their plain form, in the order the SQL translate() uses. */
export const LETTER_MAP = [
  ['\u0671', '\u0627'], // alef wasla -> alef
  ['\u0623', '\u0627'], // alef with hamza above
  ['\u0625', '\u0627'], // alef with hamza below
  ['\u0622', '\u0627'], // alef with madda
  ['\u0649', '\u064A'], // alef maqsura -> ya
  ['\u0629', '\u0647'], // ta marbuta -> ha
];

const stripped = new Set();
for (const [from, to] of STRIPPED_RANGES) {
  for (let code = from; code <= to; code += 1) stripped.add(code);
}
const letterMap = new Map(LETTER_MAP);

export function normalise(input) {
  if (typeof input !== 'string' || input.length === 0) return '';
  let out = '';
  for (const char of input) {
    const code = char.codePointAt(0);
    if (stripped.has(code)) continue;
    out += letterMap.get(char) ?? char;
  }
  return out.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * The other spelling of a word the Uthmani text writes differently.
 *
 * The mushaf writes some words with a waw where a reader types a ta marbuta:
 * الصلاة in ordinary writing is الصَّلَوٰة in the Uthmani text, and the dagger
 * alef is dropped by the normaliser, so the two sides end up as "الصلوه" and
 * "الصلاه" and never meet. This returns the second form to try, or null when
 * the word cannot differ.
 */
export function uthmaniVariant(term) {
  if (typeof term !== 'string' || !term.includes('اه')) return null;
  // Word by word: a plain regex cannot use \b here, because Arabic letters are
  // not word characters to JavaScript's engine.
  const words = term.split(' ');
  const mapped = words.map((word) => (word.endsWith('اه') ? `${word.slice(0, -2)}وه` : word));
  const variant = mapped.join(' ');
  return variant === term ? null : variant;
}

/** Query -> the terms that must all be present. */
export function matchTerms(query) {
  return normalise(query).split(' ').filter(Boolean);
}

/** The same rule as an SQL expression, for queries that build their own text. */
export const NORMALISE_SQL = `lower(translate(regexp_replace(coalesce(?, ''), U&'[\\064B-\\065F\\0670\\0640]', '', 'g'), U&'\\0671\\0623\\0625\\0622\\0649\\0629', U&'\\0627\\0627\\0627\\0627\\064A\\0647'))`;

/** The digits and punctuation the SQL translate() receives, exported for the test. */
export const SQL_STRIP_PATTERN = '[\\u064B-\\u065F\\u0670\\u0640]';
export const SQL_FROM = LETTER_MAP.map(([from]) => from).join('');
export const SQL_TO = LETTER_MAP.map(([, to]) => to).join('');
