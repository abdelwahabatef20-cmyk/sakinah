/**
 * Page numbers for the admin tables.
 *
 * A page of 200 is a choice a screen makes, not a ceiling the data imposes, so
 * the size comes from the query string and is clamped here. A hand-written URL
 * cannot ask for everything at once, and a nonsense value falls back to the
 * default instead of throwing.
 */

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;

export function paging(query = {}, defaultSize = DEFAULT_PAGE_SIZE) {
  const rawPage = Number.parseInt(String(query.page ?? '1'), 10);
  const rawSize = Number.parseInt(String(query.pageSize ?? defaultSize), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = Number.isFinite(rawSize) && rawSize > 0 ? Math.min(MAX_PAGE_SIZE, rawSize) : defaultSize;
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

/** What a pager needs to draw itself. */
export function pageMeta(total, { page, pageSize }) {
  return { page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)) };
}
