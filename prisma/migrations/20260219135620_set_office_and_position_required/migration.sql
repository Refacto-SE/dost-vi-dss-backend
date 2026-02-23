/*
  Warnings:

  - Made the column `position` on table `user` required. This step will fail if there are existing NULL values in that column.
  - Made the column `office` on table `user` required. This step will fail if there are existing NULL values in that column.

*/
-- Backfill existing rows to avoid constraint failure
UPDATE "user"
SET "office" = 'Unspecified Office'
WHERE "office" IS NULL OR BTRIM("office") = '';

UPDATE "user"
SET "position" = 'Unspecified Position'
WHERE "position" IS NULL OR BTRIM("position") = '';

-- AlterTable
ALTER TABLE "user" ALTER COLUMN "position" SET NOT NULL,
ALTER COLUMN "office" SET NOT NULL;
