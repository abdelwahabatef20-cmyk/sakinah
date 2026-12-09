#!/usr/bin/env node
/**
 * Corrects hadith licence rows that were cleared under a Quran-text reference.
 *
 * TZL-2026-UI, TZL-2026-BULK and TZL-2026-OTHER are Tanzil references. Tanzil
 * licenses Quran text; it says nothing about hadith, and those rows are hadith.
 * The references came from demo runs of the bulk-clear screens, not from a real
 * permission, so the honest state for those rows is `unverified`.
 *
 * Nothing is deleted. Each row keeps its history: the audit log gets one entry
 * per row saying what it was, what it is now and why, so the wrong verdict stays
 * readable instead of vanishing.
 *
 * Usage:
 *   node scripts/fix-misattributed-licences.mjs --dry-run
 *   node scripts/fix-misattributed-licences.mjs
 */
import { PrismaClient } from '@prisma/client';

const dryRun = process.argv.includes('--dry-run');
const REASON = 'Tanzil is a Quran text provider; the reference does not cover hadith rows';
const db = new PrismaClient();

const rows = await db.contentLicense.findMany({
  where: {
    contentType: 'HADITH',
    status: 'cleared',
    permissionRef: { contains: 'TZL-' },
  },
  orderBy: { id: 'asc' },
});

if (!rows.length) {
  console.log('nothing to correct: no hadith row is cleared under a Tanzil reference');
  await db.$disconnect();
  process.exit(0);
}

const byRef = rows.reduce((counts, row) => {
  counts[row.permissionRef] = (counts[row.permissionRef] ?? 0) + 1;
  return counts;
}, {});

console.log(`${rows.length} hadith licence rows cleared under a Tanzil reference:`);
for (const [ref, count] of Object.entries(byRef)) console.log(`  ${ref}: ${count}`);

if (dryRun) {
  console.log('dry run: nothing written');
  await db.$disconnect();
  process.exit(0);
}

let changed = 0;
for (const row of rows) {
  await db.$transaction([
    db.auditLog.create({
      data: {
        actorId: null,
        action: 'license.transition',
        entity: 'content_license',
        entityId: row.id,
        before: { status: row.status, permissionRef: row.permissionRef },
        after: { status: 'unverified', via: 'correction', reason: REASON },
      },
    }),
    db.contentLicense.update({
      where: { id: row.id },
      data: {
        status: 'unverified',
        permissionRef: null,
        verifiedById: null,
        verifiedAt: null,
      },
    }),
  ]);
  changed += 1;
}

const remaining = await db.contentLicense.count({
  where: { contentType: 'HADITH', status: 'cleared', permissionRef: { contains: 'TZL-' } },
});
console.log(`corrected ${changed} rows, ${remaining} left with a Tanzil reference`);
await db.$disconnect();
