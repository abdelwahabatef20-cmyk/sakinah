/**
 * Tafsir. Two sources, one shape.
 *
 * - When the app is built against the API, the server answers: it applies the
 *   licence gate itself and only returns cleared commentary.
 * - Otherwise the dataset in public/data/tafsir is read directly, and the build
 *   only copies that directory when TAFSIR_PUBLISHED is true.
 *
 * A missing dataset is the gate working, not a broken page.
 */
import { api, isApiConfigured } from '@/lib/api';

async function localJson(path) {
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

const localTafsirRepository = {
  async getEditions() {
    try {
      const data = await localJson('/data/tafsir/index.json');
      return { editions: data.editions ?? [], source: data.source ?? null };
    } catch (error) {
      if (error?.status === 404) return { editions: [], unpublished: true };
      throw error;
    }
  },

  async getSurah(editionId, surah) {
    const file = `/data/tafsir/${editionId}/${String(surah).padStart(3, '0')}.json`;
    try {
      const rows = await localJson(file);
      return { entries: rows.map((row) => ({ ayahNumber: row.ayah, text: row.text })) };
    } catch (error) {
      if (error?.status === 404) return { entries: [], unpublished: true };
      throw error;
    }
  },
};

const apiTafsirRepository = {
  async getEditions() {
    const data = await api.tafsirBooks();
    return {
      editions: (data.books ?? []).map((book) => ({
        id: book.slug,
        nameAr: book.nameAr,
        nameEn: book.nameEn,
        authorAr: book.authorAr,
        authorEn: book.authorEn,
        ayahCount: book.publishedEntries ?? 0,
      })),
      source: null,
    };
  },

  async getSurah(editionId, surah) {
    const data = await api.tafsirSurah(editionId, surah);
    return {
      entries: (data.entries ?? []).map((entry) => ({
        ayahNumber: entry.ayahNumber,
        text: entry.text,
      })),
      // Nothing cleared for the whole edition is the gate holding, not an empty surah.
      unpublished: (data.publishedEntries ?? 0) === 0,
    };
  },
};

export const tafsirRepository = isApiConfigured() ? apiTafsirRepository : localTafsirRepository;
