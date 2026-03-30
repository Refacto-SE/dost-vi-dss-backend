/*
  Warnings:

  - You are about to drop the column `success_score` on the `evaluation` table. All the data in the column will be lost.
  - Added the required column `classification` to the `evaluation` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "SectionClassification" AS ENUM ('Low', 'Medium', 'High');

-- AlterTable
ALTER TABLE "evaluation" DROP COLUMN "success_score",
ADD COLUMN     "classification" "SectionClassification" NOT NULL;
