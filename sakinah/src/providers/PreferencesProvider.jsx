import { createContext, useCallback, useContext, useEffect, useMemo, useState, } from 'react';
import { DEFAULT_RECITER_ID } from '@/data/audio/reciters';
import { STORAGE_KEYS, readStored, writeStored } from '@/lib/storage';
import { ayahKey } from '@/lib/format';
export const FONT_SIZE_MIN = 22;
export const FONT_SIZE_MAX = 54;
export const FONT_SIZE_STEP = 2;
const DEFAULTS = {
    reciterId: DEFAULT_RECITER_ID,
    quranFontSize: 32,
    showTranslation: false,
    lastRead: null,
    favorites: [],
};
const PreferencesContext = createContext(null);
const clamp = (value) => Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, value));
export function PreferencesProvider({ children }) {
    const [preferences, setPreferences] = useState(() => ({
        ...DEFAULTS,
        ...readStored(STORAGE_KEYS.preferences, {}),
    }));
    useEffect(() => {
        writeStored(STORAGE_KEYS.preferences, preferences);
    }, [preferences]);
    const patch = useCallback((changes) => setPreferences((current) => ({ ...current, ...changes })), []);
    const setReciterId = useCallback((reciterId) => patch({ reciterId }), [patch]);
    const setQuranFontSize = useCallback((quranFontSize) => patch({ quranFontSize: clamp(quranFontSize) }), [patch]);
    const increaseFontSize = useCallback(() => setPreferences((c) => ({ ...c, quranFontSize: clamp(c.quranFontSize + FONT_SIZE_STEP) })), []);
    const decreaseFontSize = useCallback(() => setPreferences((c) => ({ ...c, quranFontSize: clamp(c.quranFontSize - FONT_SIZE_STEP) })), []);
    const toggleTranslation = useCallback(() => setPreferences((c) => ({ ...c, showTranslation: !c.showTranslation })), []);
    const saveLastRead = useCallback((surahNumber, ayahNumber) => setPreferences((c) => {
        const same = c.lastRead?.surahNumber === surahNumber && c.lastRead?.ayahNumber === ayahNumber;
        if (same)
            return c;
        return {
            ...c,
            lastRead: { surahNumber, ayahNumber, updatedAt: new Date().toISOString() },
        };
    }), []);
    const toggleFavorite = useCallback((surahNumber, ayahNumber) => setPreferences((c) => {
        const key = ayahKey(surahNumber, ayahNumber);
        const exists = c.favorites.includes(key);
        return {
            ...c,
            favorites: exists ? c.favorites.filter((f) => f !== key) : [key, ...c.favorites],
        };
    }), []);
    const setFavorites = useCallback((keys) => setPreferences((c) => ({ ...c, favorites: [...new Set(keys)] })), []);
    const isFavorite = useCallback((surahNumber, ayahNumber) => preferences.favorites.includes(ayahKey(surahNumber, ayahNumber)), [preferences.favorites]);
    const value = useMemo(() => ({
        ...preferences,
        setReciterId,
        setQuranFontSize,
        increaseFontSize,
        decreaseFontSize,
        toggleTranslation,
        saveLastRead,
        toggleFavorite,
        setFavorites,
        isFavorite,
    }), [
        preferences,
        setReciterId,
        setQuranFontSize,
        increaseFontSize,
        decreaseFontSize,
        toggleTranslation,
        saveLastRead,
        toggleFavorite,
        setFavorites,
        isFavorite,
    ]);
    return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
export function usePreferences() {
    const context = useContext(PreferencesContext);
    if (!context)
        throw new Error('usePreferences must be used inside <PreferencesProvider>');
    return context;
}
