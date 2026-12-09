/**
 * Hadith, read from the dataset in public/data/hadith.
 *
 * The build only copies that directory when HADITH_PUBLISHED is true, so a
 * missing collection means it is withheld on purpose: the licence gate has not
 * cleared it. That is not an error and must not look like one to a reader.
 */
const cache = new Map();

function fetchJson(path) {
    const cached = cache.get(path);
    if (cached)
        return cached;
    const request = fetch(path).then(async (res) => {
        const type = res.headers.get('content-type') ?? '';
        // A static host answers a missing file with the app shell: 200 and HTML.
        // Anything that is not JSON did not come from the dataset, so treat it
        // as withheld rather than parsing it and failing on the HTML.
        if (!res.ok || !type.includes('application/json')) {
            const error = new Error(`Failed to load ${path} (${res.status})`);
            error.status = res.ok ? 404 : res.status;
            throw error;
        }
        return res.json();
    });
    // A failed request must not poison the cache.
    request.catch(() => cache.delete(path));
    cache.set(path, request);
    return request;
}

export const localHadithRepository = {
    async getIndex() {
        try {
            return await fetchJson('/data/hadith/index.json');
        }
        catch (error) {
            if (error?.status === 404)
                return { collections: [], unpublished: true };
            throw error;
        }
    },
    async getCollection(id) {
        try {
            return await fetchJson(`/data/hadith/${id}.json`);
        }
        catch (error) {
            if (error?.status === 404)
                return { sections: [], unpublished: true };
            throw error;
        }
    },
};
