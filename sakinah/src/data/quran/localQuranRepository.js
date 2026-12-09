/**
 * Reads the Quran dataset that ships inside public/data/quran.
 *
 * - `index.json` (~40 KB) is loaded once and cached in memory.
 * - Each surah is a separate file, loaded the first time it is opened and then
 *   cached, so opening Al-Baqarah never downloads the whole Quran (NFR-01).
 */
const cache = new Map();
function fetchJson(path) {
    const cached = cache.get(path);
    if (cached)
        return cached;
    const request = fetch(path).then((res) => {
        if (!res.ok)
            throw new Error(`Failed to load ${path} (${res.status})`);
        return res.json();
    });
    // A failed request must not poison the cache.
    request.catch(() => cache.delete(path));
    cache.set(path, request);
    return request;
}
const surahFile = (number) => `/data/quran/surahs/${String(number).padStart(3, '0')}.json`;
export const localQuranRepository = {
    getIndex() {
        return fetchJson('/data/quran/index.json');
    },
    getSurah(number) {
        return fetchJson(surahFile(number));
    },
    async getDailyVerse(date = new Date()) {
        const verses = await fetchJson('/data/quran/verses.json');
        // Stable for the whole calendar day, different every day.
        const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000);
        return verses[dayOfYear % verses.length];
    },
};
