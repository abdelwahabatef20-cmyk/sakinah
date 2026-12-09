import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { usePreferences } from '@/providers/PreferencesProvider';
import { useAuth } from '@/providers/AuthProvider';
import { quranRepository } from '@/data/quran';
import { api, isApiConfigured } from '@/lib/api';
import { ayahKey } from '@/lib/format';

const FavouritesContext = createContext(null);

/**
 * Favourites for the whole app.
 *
 * The list is kept on this device (via preferences) so the reader works with
 * no server, and is mirrored to the account when one is signed in. Keys are
 * `surah:ayah`; the API stores the global ayah number, so the two are mapped
 * through the Quran index rather than guessed.
 *
 * `status` says where the list lives right now, and the favourites page shows
 * it: 'device' (no account, or not signed in), 'synced' (the account holds the
 * list), 'offline' (the account exists but the last call failed).
 */
export function FavouritesProvider({ children }) {
  const { favorites, setFavorites, toggleFavorite: toggleLocal } = usePreferences();
  const { user } = useAuth();
  const [status, setStatus] = useState(isApiConfigured() ? 'syncing' : 'device');
  const offsetsRef = useRef(null);

  /** Index of surahs with their global-ayah offsets, loaded once. */
  const offsets = useCallback(async () => {
    if (offsetsRef.current) return offsetsRef.current;
    const index = await quranRepository.getIndex();
    const surahs = Array.isArray(index) ? index : (index.surahs ?? []);
    let running = 0;
    const map = surahs.map((surah) => {
      const entry = { number: surah.number, count: surah.numberOfAyahs ?? surah.ayahCount, first: running + 1 };
      running += entry.count;
      return entry;
    });
    offsetsRef.current = map;
    return map;
  }, []);

  const toGlobal = useCallback(
    async (key) => {
      const [surahNumber, ayahNumber] = key.split(':').map(Number);
      const map = await offsets();
      const surah = map.find((item) => item.number === surahNumber);
      if (!surah || ayahNumber < 1 || ayahNumber > surah.count) return null;
      return surah.first + ayahNumber - 1;
    },
    [offsets],
  );

  const toKey = useCallback(
    async (globalNumber) => {
      const map = await offsets();
      const surah = map.find((item) => globalNumber >= item.first && globalNumber < item.first + item.count);
      return surah ? ayahKey(surah.number, globalNumber - surah.first + 1) : null;
    },
    [offsets],
  );

  // One sync on load: merge what this device holds into the account, then let
  // the account's list win. If anything fails, the device list stays untouched.
  useEffect(() => {
    if (!isApiConfigured()) return;
    let alive = true;
    (async () => {
      try {
        if (!user) {
          setStatus('device');
          return;
        }
        if (favorites.length) {
          const items = [];
          for (const key of favorites) {
            const id = await toGlobal(key);
            if (id) items.push({ type: 'ayah', id });
          }
          if (items.length) await api.mergeFavourites(items);
        }
        const remote = await api.listFavourites();
        if (!alive) return;
        const keys = [];
        for (const row of remote.favourites.ayah ?? []) {
          const key = await toKey(row.ayahId);
          if (key) keys.push(key);
        }
        setFavorites(keys);
        setStatus('synced');
      } catch {
        if (alive) setStatus('offline');
      }
    })();
    return () => {
      alive = false;
    };
    // Runs when the signed-in user changes; later toggles go through toggleFavorite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const toggleFavorite = useCallback(
    async (surahNumber, ayahNumber) => {
      const key = ayahKey(surahNumber, ayahNumber);
      const wasFavorite = favorites.includes(key);
      toggleLocal(surahNumber, ayahNumber);
      if (!isApiConfigured() || !user || status === 'device') return;
      try {
        const id = await toGlobal(key);
        if (!id) return;
        if (wasFavorite) await api.removeFavourite('ayah', id);
        else await api.addFavourite('ayah', id);
        setStatus('synced');
      } catch {
        setStatus('offline');
      }
    },
    [favorites, status, user, toggleLocal, toGlobal],
  );

  const isFavorite = useCallback((surahNumber, ayahNumber) => favorites.includes(ayahKey(surahNumber, ayahNumber)), [favorites]);

  const value = useMemo(
    () => ({
      favorites,
      count: favorites.length,
      status,
      isFavorite,
      toggleFavorite,
    }),
    [favorites, status, isFavorite, toggleFavorite],
  );

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) throw new Error('useFavourites must be used inside <FavouritesProvider>');
  return context;
}
