/*
  Warnings:

  - Added the required column `overall_success_score` to the `project` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "project" ADD COLUMN     "overall_success_score" DOUBLE PRECISION NOT NULL;
