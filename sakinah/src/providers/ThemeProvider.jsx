import { createContext, useCallback, useContext, useEffect, useMemo, useState, } from 'react';
import { STORAGE_KEYS, readStoredString, writeStored } from '@/lib/storage';
const ThemeContext = createContext(null);
const THEME_COLOR = {
    light: '#F6F1E6',
    dark: '#07100E',
};
function initialTheme() {
    const stored = readStoredString(STORAGE_KEYS.theme, '');
    if (stored === 'light' || stored === 'dark')
        return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
export function ThemeProvider({ children }) {
    const [theme, setThemeState] = useState(initialTheme);
    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', theme === 'dark');
        root.classList.toggle('light', theme === 'light');
        writeStored(STORAGE_KEYS.theme, theme);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta)
            meta.setAttribute('content', THEME_COLOR[theme]);
    }, [theme]);
    const setTheme = useCallback((next) => setThemeState(next), []);
    const toggleTheme = useCallback(() => setThemeState((current) => (current === 'dark' ? 'light' : 'dark')), []);
    const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context)
        throw new Error('useTheme must be used inside <ThemeProvider>');
    return context;
}
