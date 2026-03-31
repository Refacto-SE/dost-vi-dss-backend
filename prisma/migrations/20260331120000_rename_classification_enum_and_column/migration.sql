-- Rename evaluation enum type to match new schema naming
ALTER TYPE "SectionClassification" RENAME TO "SuccessLabel";

-- Rename evaluation column to match new schema naming
ALTER TABLE "evaluation"
RENAME COLUMN "classification" TO "success_label";
