import 'dotenv/config';
/**
 * Seed: roles, permissions, and one real surah with its licence rows.
 *
 * Quran text comes from the bundled dataset, not invented. Al-Fatiha is seeded
 * with a cleared licence (Tanzil terms: verbatim, no modification, attribution).
 *
 * Nothing here withholds scripture. An earlier version of this file seeded
 * Al-Baqarah 1 with an unverified licence so the publish guard could be shown
 * against a real row. The importer reads an uncleared licence as a decision
 * someone made about that verse, so it imported the text and left it out of
 * every API response: a fresh install then served 6,235 of the 6,236 verses
 * while the reader, which reads the bundled data, showed all of them. The guard
 * is demonstrated by the tests and by the hadith, tafsir and azkar collections,
 * which are withheld for real.
 */
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';

const db = new PrismaClient();
const SURAH_FILE = new URL('../../public/data/quran/surahs/001.json', import.meta.url);

const PERMISSIONS = [
  ['content:review', 'مراجعة المحتوى', 'Review content'],
  ['content:publish', 'نشر المحتوى', 'Publish content'],
  ['licence:read', 'قراءة التراخيص', 'Read licences'],
  ['licence:verify', 'اعتماد التراخيص', 'Verify licences'],
  ['user:read', 'قراءة المستخدمين', 'Read users'],
  ['audit:read', 'قراءة سجل التدقيق', 'Read audit log'],
  ['stats:read', 'قراءة الإحصاءات', 'Read stats'],
];
const ROLES = [
  ['user', 'مستخدم', 'User', []],
  ['reviewer', 'مراجع', 'Reviewer', ['content:review', 'licence:read', 'licence:verify']],
  ['admin', 'مشرف', 'Admin', PERMISSIONS.map(([key]) => key)],
];

async function seedAccess() {
  for (const [key, labelAr, labelEn] of PERMISSIONS) {
    await db.permission.upsert({ where: { key }, create: { key, labelAr, labelEn }, update: {} });
  }
  for (const [name, labelAr, labelEn, keys] of ROLES) {
    const role = await db.role.upsert({ where: { name }, create: { name, labelAr, labelEn, isSystem: true }, update: {} });
    for (const key of keys) {
      const permission = await db.permission.findUnique({ where: { key } });
      await db.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
  }
}

async function seedSurah() {
  const surah = JSON.parse(readFileSync(SURAH_FILE, 'utf8'));
  await db.surah.upsert({
    where: { number: surah.number },
    create: {
      id: surah.number,
      number: surah.number,
      nameAr: surah.name,
      nameEn: surah.englishName,
      translationEn: surah.englishNameTranslation,
      revelationType: surah.revelationType,
      ayahCount: surah.numberOfAyahs,
      firstJuz: surah.firstJuz,
      pageStart: surah.ayahs[0].page,
      pageEnd: surah.ayahs[surah.ayahs.length - 1].page,
    },
    update: {},
  });

  for (const ayah of surah.ayahs) {
    const row = await db.ayah.upsert({
      where: { id: ayah.globalNumber },
      create: {
        id: ayah.globalNumber,
        surahId: surah.number,
        numberInSurah: ayah.numberInSurah,
        globalNumber: ayah.globalNumber,
        textUthmani: ayah.text,
        textSimple: ayah.text,
        translation: null,
        juz: ayah.juz,
        hizbQuarter: ayah.hizbQuarter,
        page: ayah.page,
        sajda: ayah.sajda ?? false,
        reviewStatus: 'approved',
      },
      update: {},
    });
    const existing = await db.contentLicense.findFirst({ where: { ayahId: row.id } });
    if (!existing) {
      await db.contentLicense.create({
        data: {
          contentType: 'QURAN_AYAH',
          ayahId: row.id,
          sourceName: 'Al Quran Cloud (quran-uthmani)',
          sourceUrl: 'https://alquran.cloud/api',
          licenseName: 'Tanzil terms: verbatim, no modification, attribution',
          licenseUrl: 'https://tanzil.net/docs/terms',
          rightsHolder: 'King Fahd Complex for the Printing of the Holy Quran',
          termsSummary: 'Attribution required; text must not be modified; free non-commercial redistribution.',
          retrievedAt: new Date(),
          status: 'cleared',
          verifiedAt: new Date(),
        },
      });
      await db.ayah.update({ where: { id: row.id }, data: { publishedAt: new Date() } });
    }
  }
}

async function main() {
  await seedAccess();
  await seedSurah();
  console.log('seeded', {
    permissions: await db.permission.count(),
    roles: await db.role.count(),
    surahs: await db.surah.count(),
    ayahs: await db.ayah.count(),
    published: await db.ayah.count({ where: { publishedAt: { not: null } } }),
    licenses: await db.contentLicense.count(),
  });
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => db.$disconnect());
