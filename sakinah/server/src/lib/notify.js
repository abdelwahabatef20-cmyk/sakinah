/**
 * In-app notifications.
 *
 * FR-10 in the SRS names four moments a reader hears about: entering a
 * competition, an entry being accepted or rejected, a competition nearing its
 * end, and results being announced. This file is where the first, second and
 * fourth are written; the third belongs to a scheduled sweep, because nothing
 * in a request knows that a deadline is close.
 *
 * Both languages are stored on the row, not translated at read time: the
 * reader can switch language and still read a notification written last week,
 * and a title that was written in one language is never machine-translated
 * into the other.
 */
export async function notify(db, { userId, type = 'competition', titleAr, titleEn, bodyAr = null, bodyEn = null, link = null, dedupeKey = null }) {
  return db.notification.create({ data: { userId, type, titleAr, titleEn, bodyAr, bodyEn, link, dedupeKey } });
}

/**
 * The same notification for many readers, in one statement.
 *
 * `dedupeKey` makes it safe to call again: the key is prefixed with the reader's
 * id, so the unique index stops a second notice reaching the same person while
 * still letting a different reader get theirs.
 */
export async function notifyMany(db, userIds, payload) {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (unique.length === 0) return { count: 0 };
  return db.notification.createMany({
    data: unique.map((userId) => ({
      userId,
      type: payload.type ?? 'competition',
      titleAr: payload.titleAr,
      titleEn: payload.titleEn,
      bodyAr: payload.bodyAr ?? null,
      bodyEn: payload.bodyEn ?? null,
      link: payload.link ?? null,
      dedupeKey: payload.dedupeKey ? `${payload.dedupeKey}:${userId}` : null,
    })),
    // Rows whose dedupe key is already there are skipped, not an error.
    skipDuplicates: true,
  });
}
