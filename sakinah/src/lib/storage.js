/**
 * Small typed wrapper around localStorage.
 *
 * Every key is namespaced with `sakinah:` and versioned where the shape may
 * change, so a future migration can drop old data instead of crashing on it.
 * `index.html` reads `sakinah:theme` and `sakinah:lang` directly before first
 * paint, so those two keys must stay in sync with this file.
 */
export const STORAGE_KEYS = {
    theme: 'sakinah:theme',
    lang: 'sakinah:lang',
    preferences: 'sakinah:preferences:v1',
    library: 'sakinah:library:v1',
};
export function readStored(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null)
            return fallback;
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
}
export function readStoredString(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ?? fallback;
    }
    catch {
        return fallback;
    }
}
export function writeStored(key, value) {
    try {
        localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }
    catch {
        /* storage disabled (private mode): the app keeps working in memory */
    }
}
