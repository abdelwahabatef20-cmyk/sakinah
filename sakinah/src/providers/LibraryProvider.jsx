import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { libraryRepository } from '@/data/library/libraryRepository';

const LibraryContext = createContext(null);

/**
 * The reader's saved data: bookmarks, highlights and reading sessions.
 *
 * State lives here so the reader, the panels and (later) the dashboard all see
 * the same lists, and every change goes through the repository.
 */
export function LibraryProvider({ children }) {
  const [bookmarks, setBookmarks] = useState(() => libraryRepository.listBookmarks());
  const [highlights, setHighlights] = useState(() => libraryRepository.listHighlights());
  const [sessions, setSessions] = useState(() => libraryRepository.listSessions());

  const addBookmark = useCallback((bookmark) => {
    setBookmarks(libraryRepository.addBookmark(bookmark));
  }, []);

  const removeBookmark = useCallback((id) => {
    setBookmarks(libraryRepository.removeBookmark(id));
  }, []);

  const addHighlight = useCallback((highlight) => {
    setHighlights(libraryRepository.addHighlight(highlight));
  }, []);

  const removeHighlight = useCallback((id) => {
    setHighlights(libraryRepository.removeHighlight(id));
  }, []);

  const addSession = useCallback((session) => {
    setSessions(libraryRepository.addSession(session));
  }, []);

  const highlightsFor = useCallback(
    (surahNumber, ayahNumber) =>
      highlights
        .filter((item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber)
        .sort((a, b) => a.start - b.start),
    [highlights],
  );

  const value = useMemo(
    () => ({
      bookmarks,
      highlights,
      sessions,
      addBookmark,
      removeBookmark,
      addHighlight,
      removeHighlight,
      addSession,
      highlightsFor,
    }),
    [
      bookmarks,
      highlights,
      sessions,
      addBookmark,
      removeBookmark,
      addHighlight,
      removeHighlight,
      addSession,
      highlightsFor,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) throw new Error('useLibrary must be used inside <LibraryProvider>');
  return context;
}
