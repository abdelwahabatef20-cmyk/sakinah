-- The publishing gate, enforced by the database, not only by the service.
--
-- 1. A licence row points at exactly one content row, and the pointer has to
--    match content_type. This is why ContentLicense carries one nullable
--    foreign key per content type instead of a (content_type, content_id) pair:
--    a real foreign key cannot dangle.
-- 2. Nothing becomes public without a cleared licence. The trigger fires on the
--    transition into published (published_at set), and refuses the write.

ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_one_target"
CHECK (
  (CASE WHEN "ayah_id" IS NOT NULL THEN 1 ELSE 0 END
 + CASE WHEN "hadith_id" IS NOT NULL THEN 1 ELSE 0 END
 + CASE WHEN "tafsir_entry_id" IS NOT NULL THEN 1 ELSE 0 END
 + CASE WHEN "media_id" IS NOT NULL THEN 1 ELSE 0 END
 + CASE WHEN "recitation_id" IS NOT NULL THEN 1 ELSE 0 END
 + CASE WHEN "zikr_id" IS NOT NULL THEN 1 ELSE 0 END) = 1
);

ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_type_matches_target"
CHECK (
     ("content_type" = 'QURAN_AYAH'   AND "ayah_id" IS NOT NULL)
  OR ("content_type" = 'HADITH'       AND "hadith_id" IS NOT NULL)
  OR ("content_type" = 'TAFSIR_ENTRY' AND "tafsir_entry_id" IS NOT NULL)
  OR ("content_type" = 'MEDIA'        AND "media_id" IS NOT NULL)
  OR ("content_type" = 'RECITATION'   AND "recitation_id" IS NOT NULL)
  OR ("content_type" = 'ZIKR'         AND "zikr_id" IS NOT NULL)
);

CREATE OR REPLACE FUNCTION sakinah_publish_guard() RETURNS trigger AS $$
DECLARE
  target_column text;
  cleared       boolean;
BEGIN
  IF NEW.published_at IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.published_at IS NOT DISTINCT FROM OLD.published_at THEN
    RETURN NEW;
  END IF;

  target_column := CASE TG_TABLE_NAME
    WHEN 'ayahs'            THEN 'ayah_id'
    WHEN 'hadiths'          THEN 'hadith_id'
    WHEN 'tafsir_entries'   THEN 'tafsir_entry_id'
    WHEN 'media'            THEN 'media_id'
    WHEN 'recitation_audio' THEN 'recitation_id'
    WHEN 'zikrs'            THEN 'zikr_id'
  END;

  IF target_column IS NULL THEN
    RAISE EXCEPTION 'publish guard: table % is not a content table', TG_TABLE_NAME;
  END IF;

  EXECUTE format(
    'SELECT EXISTS (SELECT 1 FROM content_licenses WHERE status = ''cleared'' AND %I = $1)',
    target_column
  ) INTO cleared USING NEW.id;

  IF NOT cleared THEN
    RAISE EXCEPTION 'publish blocked: % % has no cleared licence', TG_TABLE_NAME, NEW.id
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "ayahs"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "hadiths"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "tafsir_entries"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "media"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "recitation_audio"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
CREATE TRIGGER publish_guard BEFORE INSERT OR UPDATE OF published_at ON "zikrs"
  FOR EACH ROW EXECUTE FUNCTION sakinah_publish_guard();
