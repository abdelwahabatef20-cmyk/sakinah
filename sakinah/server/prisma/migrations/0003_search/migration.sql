-- Search, with the same normalisation the API uses (server/src/lib/arabic.js).
--
-- 'simple' is deliberate: the default PostgreSQL image ships no Arabic stemmer,
-- so text is normalised by hand (harakat and tatweel stripped, alef variants and
-- alef maqsura and ta marbuta folded) and indexed without stemming. A stemmer can
-- replace this later without changing the API contract.

CREATE OR REPLACE FUNCTION sakinah_normalise(input text) RETURNS text AS $$
  SELECT lower(
    translate(
      regexp_replace(coalesce(input, ''), U&'[\064B-\065F\0670\0640]', '', 'g'),
      U&'\0671\0623\0625\0622\0649\0629',
      U&'\0627\0627\0627\0627\064A\0647'
    )
  );
$$ LANGUAGE sql IMMUTABLE;

ALTER TABLE "ayahs"   ADD COLUMN "search_vector" tsvector;
ALTER TABLE "hadiths" ADD COLUMN "search_vector" tsvector;

CREATE OR REPLACE FUNCTION sakinah_ayah_search_vector() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('simple',
    sakinah_normalise(NEW.text_simple) || ' ' || sakinah_normalise(coalesce(NEW.translation, '')));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sakinah_hadith_search_vector() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('simple',
    sakinah_normalise(NEW.text_ar) || ' ' || sakinah_normalise(coalesce(NEW.text_en, '')));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ayah_search_vector
  BEFORE INSERT OR UPDATE OF text_simple, translation ON "ayahs"
  FOR EACH ROW EXECUTE FUNCTION sakinah_ayah_search_vector();

CREATE TRIGGER hadith_search_vector
  BEFORE INSERT OR UPDATE OF text_ar, text_en ON "hadiths"
  FOR EACH ROW EXECUTE FUNCTION sakinah_hadith_search_vector();

CREATE INDEX "ayahs_search_vector_idx"   ON "ayahs"   USING GIN ("search_vector");
CREATE INDEX "hadiths_search_vector_idx" ON "hadiths" USING GIN ("search_vector");
