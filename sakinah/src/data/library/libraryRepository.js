/**
 * The reader's own data: bookmarks, highlights and reading sessions.
 *
 * Stored in localStorage today, behind this interface, so the API
 * implementation added in the accounts phase replaces one file and no
 * component changes. Shapes match the planned tables in the Phase 1 document
 * (Bookmark, Highlight, ReadingSession).
 */
import { STORAGE_KEYS, readStored, writeStored } from '@/lib/storage';

const EMPTY = { bookmarks: [], highlights: [], sessions: [] };

const read = () => ({ ...EMPTY, ...(readStored(STORAGE_KEYS.library, EMPTY) ?? {}) });
const write = (state) => writeStored(STORAGE_KEYS.library, state);

const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const libraryRepository = {
  /** Everything, for a page that wants all three lists at once. */
  getAll() {
    return read();
  },

  /* ---- Bookmarks ------------------------------------------------------ */
  listBookmarks() {
    return read().bookmarks.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  addBookmark({ surahNumber, ayahNumber, name, colour, note }) {
    const state = read();
    const exists = state.bookmarks.some(
      (item) =>
        item.surahNumber === surahNumber &&
        item.ayahNumber === ayahNumber &&
        item.name === name,
    );
    // The database will hold a unique (user, ayah, name); mirror it here so the
    // same bookmark cannot be created twice from this device either.
    if (exists) return state.bookmarks;
    const bookmark = {
      id: uid(),
      surahNumber,
      ayahNumber,
      name,
      colour,
      note: note ?? '',
      createdAt: new Date().toISOString(),
    };
    const next = { ...state, bookmarks: [bookmark, ...state.bookmarks] };
    write(next);
    return next.bookmarks;
  },

  removeBookmark(id) {
    const state = read();
    const next = { ...state, bookmarks: state.bookmarks.filter((item) => item.id !== id) };
    write(next);
    return next.bookmarks;
  },

  /* ---- Highlights ----------------------------------------------------- */
  listHighlights() {
    return read().highlights;
  },

  highlightsFor(surahNumber, ayahNumber) {
    return read().highlights.filter(
      (item) => item.surahNumber === surahNumber && item.ayahNumber === ayahNumber,
    );
  },

  addHighlight({ surahNumber, ayahNumber, start, end, colour, note }) {
    const state = read();
    const highlight = {
      id: uid(),
      surahNumber,
      ayahNumber,
      start,
      end,
      colour,
      note: note ?? '',
      createdAt: new Date().toISOString(),
    };
    const next = { ...state, highlights: [...state.highlights, highlight] };
    write(next);
    return next.highlights;
  },

  removeHighlight(id) {
    const state = read();
    const next = { ...state, highlights: state.highlights.filter((item) => item.id !== id) };
    write(next);
    return next.highlights;
  },

  /* ---- Reading sessions ----------------------------------------------- */
  listSessions() {
    return read().sessions.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  /** Sessions shorter than 15 seconds are noise, not reading. */
  addSession({ surahNumber, fromAyah, toAyah, seconds, pages, startedAt, endedAt }) {
    if (seconds < 15) return read().sessions;
    const state = read();
    const session = {
      id: uid(),
      surahNumber,
      fromAyah,
      toAyah,
      seconds: Math.round(seconds),
      pages,
      startedAt,
      endedAt,
    };
    const next = { ...state, sessions: [session, ...state.sessions].slice(0, 500) };
    write(next);
    return next.sessions;
  },
};
