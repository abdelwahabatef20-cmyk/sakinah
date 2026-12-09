import { createContext, useCallback, useContext, useEffect, useMemo, useState, } from 'react';
import { STORAGE_KEYS, readStoredString, writeStored } from '@/lib/storage';
import { ar, en } from './dictionary';
const LocaleContext = createContext(null);
const TITLES = {
    ar: 'سَكِينَة — منصة قرآنية متكاملة',
    en: 'Sakinah — A Quranic platform',
};
export function LocaleProvider({ children }) {
    const [lang, setLangState] = useState(() => readStoredString(STORAGE_KEYS.lang, 'ar'));
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    useEffect(() => {
        const root = document.documentElement;
        root.lang = lang;
        root.dir = dir;
        document.title = TITLES[lang];
        writeStored(STORAGE_KEYS.lang, lang);
    }, [lang, dir]);
    const setLang = useCallback((next) => setLangState(next), []);
    const toggleLang = useCallback(() => setLangState((current) => (current === 'ar' ? 'en' : 'ar')), []);
    const t = useCallback((key, vars) => {
        // A screen can ask for a key that does not apply in its current shape
        // (a row with no position, say). An empty string is a missing word, not
        // a blank page, so it never takes the render down.
        if (typeof key !== 'string') return '';
        const dictionary = lang === 'ar' ? ar : en;
        let text = dictionary[key] ?? key;
        if (vars) {
            for (const [name, value] of Object.entries(vars)) {
                text = text.replaceAll(`{${name}}`, String(value));
            }
        }
        return text;
    }, [lang]);
    const value = useMemo(() => ({ lang, dir, isRtl: dir === 'rtl', setLang, toggleLang, t }), [lang, dir, setLang, toggleLang, t]);
    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
    const context = useContext(LocaleContext);
    if (!context)
        throw new Error('useLocale must be used inside <LocaleProvider>');
    return context;
}
