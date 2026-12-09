-- A notification can be tied to a stable key, so a sweep that runs twice writes
-- the same notice once. Nullable: most notifications are not deduplicated.
ALTER TABLE "notifications" ADD COLUMN "dedupe_key" text;
CREATE UNIQUE INDEX "notifications_dedupe_key_key" ON "notifications"("dedupe_key");
