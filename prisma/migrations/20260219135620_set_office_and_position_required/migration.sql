/*
  Warnings:

  - Made the column `position` on table `user` required. This step will fail if there are existing NULL values in that column.
  - Made the column `office` on table `user` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "user" ALTER COLUMN "position" SET NOT NULL,
ALTER COLUMN "office" SET NOT NULL;
