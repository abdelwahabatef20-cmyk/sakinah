-- Authorship for content typed into the dashboard.
--
-- Imported rows keep these null: an import has a dataset, not an author. A row
-- created or edited in the dashboard records who did it and when, and the audit
-- log keeps the history. Nullable on purpose so existing rows survive the
-- migration without inventing an author for them.

ALTER TABLE "hadiths"
  ADD COLUMN "created_by_id" TEXT,
  ADD COLUMN "updated_by_id" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "hadiths"
  ADD CONSTRAINT "hadiths_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "hadiths_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tafsir_entries"
  ADD COLUMN "created_by_id" TEXT,
  ADD COLUMN "updated_by_id" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "tafsir_entries"
  ADD CONSTRAINT "tafsir_entries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "tafsir_entries_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "zikrs"
  ADD COLUMN "created_by_id" TEXT,
  ADD COLUMN "updated_by_id" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "zikrs"
  ADD CONSTRAINT "zikrs_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "zikrs_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "hadiths_created_by_id_idx" ON "hadiths"("created_by_id");
CREATE INDEX "tafsir_entries_created_by_id_idx" ON "tafsir_entries"("created_by_id");
CREATE INDEX "zikrs_created_by_id_idx" ON "zikrs"("created_by_id");
