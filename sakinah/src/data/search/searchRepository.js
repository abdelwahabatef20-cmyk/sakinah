/**
 * Search. Two sources, one shape, same rule as tafsir and azkar.
 *
 * - With the API configured the server answers, in one statement, over the rows
 *   that are published and whose licence is cleared.
 * - Otherwise the search runs in the browser over the index the build writes
 *   from the same published files (scripts/search-index.mjs). A section whose
 *   dataset was withheld is absent from that index, which is how this screen
 *   knows to say "not published yet" instead of "no match".
 *
 * Both sources answer the same shape, so the screen does not know which one it
 * is talking to.
 */
import { api, isApiConfigured } from '@/lib/api';
import { matchesAllTokens, normalizeForSearch, searchTokens, snippet } from '@/lib/search';

/** The order the screen shows them in, published or not. */
export const SEARCH_GROUP_KEYS = ['quran', 'hadith', 'tafsir', 'azkar'];

/** How many results one section shows. The count beside it is the real total. */
export const SEARCH_LIMIT = 20;

async function fetchJson(path) {
    const response = await fetch(path);
    const type = response.headers.get('content-type') ?? '';
    // A static host answers a missing file with the app shell: 200 and HTML.
    if (!response.ok || !type.includes('application/json')) {
        const error = new Error(`Failed to load ${path} (${response.status})`);
        error.status = response.ok ? 404 : response.status;
        throw error;
    }
    return response.json();
}

let manifestPromise = null;
function localManifest() {
    if (!manifestPromise) {
        manifestPromise = fetchJson('/data/search/manifest.json').catch((error) => {
            if (error?.status === 404) return { groups: [] };
            manifestPromise = null;
            throw error;
        });
    }
    return manifestPromise;
}

const shards = new Map();

/**
 * One section's rows, with their text normalised once per session.
 *
 * Normalising is the expensive half of a search and the dataset does not change
 * inside a page load, so it happens when the section arrives, not per query.
 */
function localShard(key) {
    const cached = shards.get(key);
    if (cached) return cached;
    const request = fetchJson(`/data/search/${key}.json`).then((data) => ({
        rows: data.rows ?? [],
        normalised: (data.rows ?? []).map((row) => normalizeForSearch(row[3])),
    }));
    request.catch(() => shards.delete(key));
    shards.set(key, request);
    return request;
}

/** Every section in the order the screen shows them, before any work is done. */
function emptyGroups(published) {
    return SEARCH_GROUP_KEYS.map((key) => ({
        key,
        available: published.has(key),
        loading: published.has(key),
        count: 0,
        results: [],
    }));
}

const localSearchRepository = {
    async search(query, { limit = SEARCH_LIMIT, onGroup } = {}) {
        const tokens = searchTokens(query);
        const manifest = await localManifest();
        const published = new Set((manifest.groups ?? []).map((group) => group.key));
        const groups = emptyGroups(published);

        if (!tokens.length) {
            for (const group of groups) group.loading = false;
            return { groups, total: 0 };
        }

        await Promise.all(
            groups.map(async (group) => {
                if (!group.available) {
                    group.loading = false;
                    onGroup?.({ ...group });
                    return;
                }
                try {
                    const shard = await localShard(group.key);
                    for (let index = 0; index < shard.rows.length; index += 1) {
                        if (!matchesAllTokens(shard.normalised[index], tokens)) continue;
                        group.count += 1;
                        if (group.results.length >= limit) continue;
                        const [id, title, titleEn, text, link] = shard.rows[index];
                        group.results.push({ id, title, titleEn, text: snippet(text, tokens), link });
                    }
                } catch {
                    // A section that cannot be read is not an empty section.
                    group.failed = true;
                }
                group.loading = false;
                // Rendered as it arrives: the sections load in parallel and the
                // reader should not wait for the largest one to see the rest.
                onGroup?.({ ...group, results: [...group.results] });
            }),
        );

        return { groups, total: groups.reduce((sum, group) => sum + group.count, 0) };
    },
};

const apiSearchRepository = {
    async search(query, { limit = SEARCH_LIMIT, onGroup } = {}) {
        const data = await api.search(query, limit);
        const groups = (data.groups ?? []).map((group) => ({
            key: group.key,
            available: group.available !== false,
            loading: false,
            count: group.count ?? (group.results ?? []).length,
            results: group.results ?? [],
        }));
        for (const group of groups) onGroup?.(group);
        return { groups, total: data.total ?? groups.reduce((sum, group) => sum + group.count, 0) };
    },
};

export const searchRepository = isApiConfigured() ? apiSearchRepository : localSearchRepository;
