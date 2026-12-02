-- Per-programme override of the site-wide "What we provide" line.
-- NULL keeps every existing programme on the site-wide wording.
ALTER TABLE "Program" ADD COLUMN "whatWeProvide" TEXT;
