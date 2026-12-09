/**
 * Azkar. Two sources, one shape, same rule as tafsir.
 *
 * - With the API configured the server answers and applies the licence gate.
 * - Otherwise the dataset in public/data/azkar is read directly, and the build
 *   only copies that directory when AZKAR_PUBLISHED is true.
 *
 * A missing dataset is the gate working, not a broken page.
 */
import { api, isApiConfigured } from '@/lib/api';

async function localJson(path) {
  const response = await fetch(path);
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !type.includes('application/json')) {
    const error = new Error(`Failed to load ${path} (${response.status})`);
    error.status = response.ok ? 404 : response.status;
    throw error;
  }
  return response.json();
}

/** The index carries the section names and the source note; read it once. */
let indexPromise = null;
function localIndex() {
  if (!indexPromise) {
    indexPromise = localJson('/data/azkar/index.json').catch((error) => {
      indexPromise = null;
      throw error;
    });
  }
  return indexPromise;
}

const localAzkarRepository = {
  async getCategories() {
    try {
      const data = await localIndex();
      return {
        categories: (data.categories ?? []).map((category) => ({
          slug: category.slug,
          nameAr: category.nameAr,
          nameEn: category.nameEn,
          count: category.count ?? 0,
        })),
        source: data.source ?? null,
      };
    } catch (error) {
      if (error?.status === 404) return { categories: [], unpublished: true };
      throw error;
    }
  },

  async getCategory(slug) {
    let index;
    try {
      index = await localIndex();
    } catch (error) {
      if (error?.status === 404) return { zikrs: [], unpublished: true };
      throw error;
    }
    const category = (index.categories ?? []).find((entry) => entry.slug === slug) ?? null;

    try {
      const rows = await localJson(`/data/azkar/${slug}.json`);
      return {
        category,
        source: index.source ?? null,
        zikrs: rows.map((row, position) => ({
          id: `${slug}-${position + 1}`,
          textAr: row.textAr,
          repeatCount: row.repeatCount ?? 1,
          source: row.sourceRef ?? null,
          remote: false,
        })),
      };
    } catch (error) {
      if (error?.status === 404) return { zikrs: [], unpublished: true };
      throw error;
    }
  },
};

const apiAzkarRepository = {
  async getCategories() {
    const data = await api.azkarCategories();
    return {
      categories: (data.categories ?? [])
        .filter((category) => (category.publishedZikrs ?? 0) > 0)
        .map((category) => ({
          slug: category.slug,
          nameAr: category.nameAr,
          nameEn: category.nameEn,
          count: category.publishedZikrs,
        })),
      source: null,
    };
  },

  async getCategory(slug) {
    const data = await api.azkarCategory(slug);
    return {
      category: data.category ?? null,
      source: null,
      zikrs: (data.zikrs ?? []).map((zikr) => ({ ...zikr, remote: true })),
      unpublished: (data.count ?? 0) === 0,
    };
  },
};

export const azkarRepository = isApiConfigured() ? apiAzkarRepository : localAzkarRepository;
