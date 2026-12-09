/**
 * The scheduled half of FR-10-03.
 *
 *   npm run notify:closing            (from server/)
 *   npm --prefix server run notify:closing   (from the repository root)
 *
 * Safe to run on a timer: readers who already have this competition's closing
 * notice get nothing the second time. Exit code is 1 when the sweep throws, so
 * a cron mailer or a process manager notices.
 */
import { getDb } from '../lib/db.js';
import { sendClosingNotices } from '../lib/closing-notices.js';

const db = getDb();

try {
  const summary = await sendClosingNotices(db);
  console.log(
    `closing notices: ${summary.considered} competition(s) inside the window, ${summary.written} notice(s) written`,
  );
  for (const row of summary.competitions) {
    console.log(`  ${row.slug}: ${row.readers} registered, ${row.written} written`);
  }
} catch (error) {
  console.error('closing notices failed:', error?.message ?? error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
