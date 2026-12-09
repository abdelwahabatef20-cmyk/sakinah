import { useCallback, useEffect, useState } from 'react';

import { api, isApiConfigured } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';

/**
 * Favourited adhkar.
 *
 * Kept on this device so the section works with no server, and mirrored to the
 * account when one is signed in. The device list is the one the page reads:
 * a failed mirror call must never lose a favourite the reader just made.
 */
const KEY = 'sakinah:zikr-favourites';
const EVENT = 'sakinah:zikr-favourites-changed';

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function write(ids) {
  localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(EVENT));
}

export function useZikrFavourites() {
  const { user } = useAuth();
  const [ids, setIds] = useState(() => read());

  useEffect(() => {
    const sync = () => setIds(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isFavourite = useCallback((id) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id, { mirror = false } = {}) => {
      const current = read();
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      write(next);
      setIds(next);

      // Best effort: the account copy follows the device, not the other way round.
      // Only ids the server issued can be mirrored; the bundled dataset uses
      // local ids, which mean nothing to the account.
      if (mirror && isApiConfigured() && user) {
        const call = next.includes(id)
          ? api.addFavourite('zikr', id)
          : api.removeFavourite('zikr', id);
        call.catch(() => {});
      }
    },
    [user],
  );

  return { ids, isFavourite, toggle };
}
