/*
  Warnings:

  - Added the required column `budget` to the `project` table without a default value. This is not possible if the table is not empty.
  - Added the required column `duration_months` to the `project` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "project" ADD COLUMN     "budget" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "duration_months" INTEGER NOT NULL,
ADD COLUMN     "sector" TEXT;
