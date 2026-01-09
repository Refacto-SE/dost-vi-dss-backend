/*
  Warnings:

  - Added the required column `document_type` to the `project_file` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('PROJECT_PROPOSAL', 'TNA');

-- AlterTable
ALTER TABLE "project_file" ADD COLUMN     "document_type" "DocumentType" NOT NULL;
