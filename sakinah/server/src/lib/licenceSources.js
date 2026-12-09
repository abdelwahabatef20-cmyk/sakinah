/**
 * Licence rows grouped by the source they came from.
 *
 * A reviewer does not think in rows. "3,444 hadith rows" is one decision if they
 * all come from the same edition with the same terms, and the admin API has to
 * say so plainly. A source is identified by the pair (sourceName, sourceUrl):
 * the same name with a different address is a different origin, and a row with
 * no address is its own source rather than merging with anything else.
 *
 * Grouping lives here, away from Express, so the counting is unit-testable
 * without a database.
 */

/** Stable identity for a source. Never build this string anywhere else. */
export function sourceKey(row) {
  return `${row.sourceName}::${row.sourceUrl ?? ''}`;
}

const TYPE_ORDER = ['QURAN_AYAH', 'HADITH', 'TAFSIR_ENTRY', 'RECITATION', 'ZIKR', 'MEDIA'];

/**
 * Groups licence rows into one entry per source.
 *
 * The entry carries what a reviewer needs to decide: the terms as recorded, the
 * evidence link, how many rows depend on it and which content types they cover.
 * Ordering is by row count, largest first, because that is the decision that
 * unblocks the most content.
 */
export function groupLicenceSources(rows) {
  const groups = new Map();

  for (const row of rows) {
    const key = sourceKey(row);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        sourceName: row.sourceName,
        sourceUrl: row.sourceUrl ?? null,
        licenseName: row.licenseName ?? null,
        licenseUrl: row.licenseUrl ?? null,
        rightsHolder: row.rightsHolder ?? null,
        permissionRef: row.permissionRef ?? null,
        termsSummary: row.termsSummary ?? null,
        retrievedAt: row.retrievedAt ?? null,
        status: row.status ?? null,
        rows: 0,
        types: [],
        ids: [],
        verifiedAt: null,
      };
      groups.set(key, group);
    }
    group.rows += 1;
    group.ids.push(row.id);
    if (!group.types.some((entry) => entry.type === row.contentType)) {
      group.types.push({ type: row.contentType, rows: 0, labels: [] });
    }
    const type = group.types.find((entry) => entry.type === row.contentType);
    type.rows += 1;
    if (!group.permissionRef && row.permissionRef) group.permissionRef = row.permissionRef;
    if (!group.verifiedAt && row.verifiedAt) group.verifiedAt = row.verifiedAt;
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      types: group.types.sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type)),
    }))
    .sort((a, b) => b.rows - a.rows || a.sourceName.localeCompare(b.sourceName));
}

/**
 * What a source-level decision would do, row by row.
 *
 * Every row passes the same transition rule as a single decision, so a source
 * decision can never move a row the per-row path would refuse. Rows that cannot
 * move come back with a reason instead of being silently skipped.
 */
export function planSourceDecision(rows, status, canTransition) {
  const apply = [];
  const skipped = [];
  for (const row of rows) {
    if (!canTransition(row.status, status)) {
      skipped.push({ id: row.id, reason: 'transition', from: row.status, to: status });
      continue;
    }
    apply.push(row);
  }
  return { apply, skipped };
}
