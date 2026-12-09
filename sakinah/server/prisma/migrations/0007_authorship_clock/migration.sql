-- One clock for authorship timestamps.
--
-- 0006 added created_at / updated_at with a SQL default that used the session
-- time zone, while Prisma writes UTC into these columns. Rows the import
-- created therefore sat two hours "ahead" of anything the dashboard writes,
-- which sorted a fresh draft underneath the imported rows. Fix the default and
-- pull the rows with no author back onto the same clock.

ALTER TABLE "hadiths"
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

ALTER TABLE "tafsir_entries"
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

ALTER TABLE "zikrs"
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

UPDATE "hadiths"
   SET "created_at" = "created_at" - make_interval(secs => EXTRACT(EPOCH FROM (now() - (now() AT TIME ZONE 'UTC')))::int)
 WHERE "created_by_id" IS NULL;

UPDATE "tafsir_entries"
   SET "created_at" = "created_at" - make_interval(secs => EXTRACT(EPOCH FROM (now() - (now() AT TIME ZONE 'UTC')))::int)
 WHERE "created_by_id" IS NULL;

UPDATE "zikrs"
   SET "created_at" = "created_at" - make_interval(secs => EXTRACT(EPOCH FROM (now() - (now() AT TIME ZONE 'UTC')))::int)
 WHERE "created_by_id" IS NULL;
