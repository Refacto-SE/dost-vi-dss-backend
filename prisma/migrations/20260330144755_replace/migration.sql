-- CreateEnum
CREATE TYPE "SectionClassification" AS ENUM ('Low', 'Medium', 'High');

-- 1) Add the new column as nullable first so existing rows remain valid.
ALTER TABLE "evaluation"
ADD COLUMN "classification" "SectionClassification";

-- 2) Backfill from previous numeric score values.
UPDATE "evaluation"
SET "classification" = CASE
  WHEN "success_score" >= 100 THEN 'High'::"SectionClassification"
  WHEN "success_score" >= 31 AND "success_score" < 100 THEN 'Medium'::"SectionClassification"
  ELSE 'Low'::"SectionClassification"
END;

-- 3) Enforce required classification only after backfill.
ALTER TABLE "evaluation"
ALTER COLUMN "classification" SET NOT NULL;

-- 4) Drop legacy numeric score column.
ALTER TABLE "evaluation"
DROP COLUMN "success_score";
