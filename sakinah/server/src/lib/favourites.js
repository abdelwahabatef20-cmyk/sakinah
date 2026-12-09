/**
 * Favourites are four typed tables, not one polymorphic table (proposal §7.4),
 * so every favourite points at something that exists. This module maps the
 * public type name to the Prisma delegate and its foreign key, in one place, so
 * a new type cannot be half-added.
 */
export const FAVOURITE_TYPES = {
  ayah: { model: 'favoriteAyah', field: 'ayahId', cast: Number },
  hadith: { model: 'favoriteHadith', field: 'hadithId', cast: String },
  zikr: { model: 'favoriteZikr', field: 'zikrId', cast: String },
  media: { model: 'favoriteMedia', field: 'mediaId', cast: String },
};

export function favouriteTarget(type) {
  return FAVOURITE_TYPES[type] ?? null;
}

/** Idempotent add. Returns { created: boolean, row }. */
export async function addFavourite(db, { userId, type, targetId }) {
  const entry = favouriteTarget(type);
  if (!entry) throw Object.assign(new Error(`Unknown favourite type: ${type}`), { status: 400 });
  const where = { userId, [entry.field]: targetId };
  const existing = await db[entry.model].findFirst({ where });
  if (existing) return { created: false, row: existing };
  const row = await db[entry.model].create({ data: where });
  return { created: true, row };
}
