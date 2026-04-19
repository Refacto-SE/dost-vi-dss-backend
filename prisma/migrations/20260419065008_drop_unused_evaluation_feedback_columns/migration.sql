/*
  Warnings:

  - You are about to drop the column `feedback_text` on the `evaluation_feedback` table. All the data in the column will be lost.
  - You are about to drop the column `is_accurate` on the `evaluation_feedback` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `evaluation_feedback` table. All the data in the column will be lost.
  - You are about to drop the column `suggested_success_rate` on the `evaluation_feedback` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "evaluation_feedback" DROP COLUMN "feedback_text",
DROP COLUMN "is_accurate",
DROP COLUMN "notes",
DROP COLUMN "suggested_success_rate";
