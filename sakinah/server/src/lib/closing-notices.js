/**
 * FR-10-03: the notice a reader gets when their competition is nearly over.
 *
 * Nothing in a request knows that a deadline is close, so this is a sweep, run
 * on a schedule rather than on a page load. Two properties matter:
 *
 *  - it is safe to run as often as you like: every notice carries a dedupe key
 *    of competition + reader, so a second run writes nothing for readers who
 *    already have theirs;
 *  - it only speaks about competitions that are open right now and end inside
 *    the window, so a competition that was cancelled, already closed, or moved
 *    further out is left alone.
 */
import { notifyMany } from './notify.js';

export const DEFAULT_WINDOW_HOURS = 24;

export async function sendClosingNotices(db, { now = new Date(), withinHours = DEFAULT_WINDOW_HOURS } = {}) {
  const until = new Date(now.getTime() + withinHours * 60 * 60 * 1000);

  const competitions = await db.competition.findMany({
    where: { status: 'running', endsAt: { gt: now, lte: until } },
    include: { registrations: { select: { userId: true } } },
  });

  const summary = { considered: competitions.length, written: 0, competitions: [] };

  for (const competition of competitions) {
    const userIds = (competition.registrations ?? []).map((row) => row.userId);
    if (userIds.length === 0) continue;

    const endsAt = new Date(competition.endsAt);
    // A countdown rather than a calendar date: the row is written once, in both
    // languages, and a bare date would have to pick one written form for both.
    const hours = Math.max(1, Math.round((endsAt.getTime() - now.getTime()) / (60 * 60 * 1000)));

    const result = await notifyMany(db, userIds, {
      type: 'competition',
      titleAr: `تنتهي «${competition.titleAr}» قريبًا`,
      titleEn: `"${competition.titleEn}" is closing soon`,
      bodyAr: `آخر موعد للمشاركة بعد ${hours} ساعة تقريبًا.`,
      bodyEn: `Entries close in about ${hours} hours.`,
      link: `/competitions/${competition.slug}`,
      dedupeKey: `competition-closing:${competition.id}`,
    });

    summary.written += result?.count ?? 0;
    summary.competitions.push({ slug: competition.slug, readers: userIds.length, written: result?.count ?? 0 });
  }

  return summary;
}
