-- A competition is scored in one unit, so a leaderboard never compares pages
-- with juz. The unit lives on the competition and every entry inherits it.
ALTER TABLE "competitions" ADD COLUMN "unit" text NOT NULL DEFAULT 'pages';
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_unit_check" CHECK ("unit" IN ('pages', 'juz', 'score'));
