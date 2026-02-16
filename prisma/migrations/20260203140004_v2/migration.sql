/*
  Warnings:

  - You are about to drop the column `factors` on the `explanation` table. All the data in the column will be lost.
  - You are about to drop the column `summary` on the `explanation` table. All the data in the column will be lost.
  - You are about to drop the column `duration_months` on the `project` table. All the data in the column will be lost.
  - You are about to drop the column `overall_success_score` on the `project` table. All the data in the column will be lost.
  - You are about to drop the column `prediction_summary` on the `project` table. All the data in the column will be lost.
  - The `created_at` column on the `project_section` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `action_items` on the `recommendation` table. All the data in the column will be lost.
  - You are about to drop the column `summary` on the `recommendation` table. All the data in the column will be lost.
  - You are about to drop the `project_file` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[evaluation_id]` on the table `explanation` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[project_id,section_id]` on the table `project_section` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[evaluation_id]` on the table `recommendation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `confidence_score` to the `evaluation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `key_insights` to the `explanation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `duration` to the `project` table without a default value. This is not possible if the table is not empty.
  - Made the column `sector` on table `project` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `category` to the `recommendation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description` to the `recommendation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `display_order` to the `recommendation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `impact_level` to the `recommendation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `recommendation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `display_order` to the `section` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "evaluation" DROP CONSTRAINT "evaluation_project_section_id_fkey";

-- DropForeignKey
ALTER TABLE "explanation" DROP CONSTRAINT "explanation_evaluation_id_fkey";

-- DropForeignKey
ALTER TABLE "project_file" DROP CONSTRAINT "project_file_project_id_fkey";

-- DropForeignKey
ALTER TABLE "project_file" DROP CONSTRAINT "project_file_uploaded_by_id_fkey";

-- DropForeignKey
ALTER TABLE "project_section" DROP CONSTRAINT "project_section_project_id_fkey";

-- DropForeignKey
ALTER TABLE "recommendation" DROP CONSTRAINT "recommendation_evaluation_id_fkey";

-- AlterTable
ALTER TABLE "evaluation" ADD COLUMN     "confidence_score" DOUBLE PRECISION NOT NULL;

-- AlterTable
ALTER TABLE "explanation" DROP COLUMN "factors",
DROP COLUMN "summary",
ADD COLUMN     "key_insights" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "project" DROP COLUMN "duration_months",
DROP COLUMN "overall_success_score",
DROP COLUMN "prediction_summary",
ADD COLUMN     "duration" TEXT NOT NULL,
ALTER COLUMN "budget" SET DATA TYPE TEXT,
ALTER COLUMN "sector" SET NOT NULL;

-- AlterTable
ALTER TABLE "project_section" DROP COLUMN "created_at",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "recommendation" DROP COLUMN "action_items",
DROP COLUMN "summary",
ADD COLUMN     "category" TEXT NOT NULL,
ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "display_order" INTEGER NOT NULL,
ADD COLUMN     "impact_level" TEXT NOT NULL,
ADD COLUMN     "title" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "section" ADD COLUMN     "display_order" INTEGER NOT NULL;

-- DropTable
DROP TABLE "project_file";

-- CreateTable
CREATE TABLE "action_item" (
    "id" UUID NOT NULL,
    "recommendation_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL,

    CONSTRAINT "action_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meta_evaluation" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "overall_success_rate" DOUBLE PRECISION NOT NULL,
    "overall_confidence" DOUBLE PRECISION NOT NULL,
    "status_label" TEXT NOT NULL,
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meta_evaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_summary" (
    "id" UUID NOT NULL,
    "meta_evaluation_id" UUID NOT NULL,
    "strengths" TEXT NOT NULL,
    "areas_for_attention" TEXT NOT NULL,
    "market_assessment" TEXT NOT NULL,

    CONSTRAINT "analysis_summary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_summary" (
    "id" UUID NOT NULL,
    "meta_evaluation_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_summary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evaluation_feedback" (
    "id" UUID NOT NULL,
    "evaluation_id" UUID NOT NULL,
    "submitted_by" UUID NOT NULL,
    "feedback_text" TEXT NOT NULL,
    "is_accurate" BOOLEAN NOT NULL,
    "suggested_success_rate" DOUBLE PRECISION,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evaluation_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "meta_evaluation_project_id_key" ON "meta_evaluation"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "analysis_summary_meta_evaluation_id_key" ON "analysis_summary"("meta_evaluation_id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_summary_meta_evaluation_id_key" ON "ai_summary"("meta_evaluation_id");

-- CreateIndex
CREATE UNIQUE INDEX "explanation_evaluation_id_key" ON "explanation"("evaluation_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_section_project_id_section_id_key" ON "project_section"("project_id", "section_id");

-- CreateIndex
CREATE UNIQUE INDEX "recommendation_evaluation_id_key" ON "recommendation"("evaluation_id");

-- AddForeignKey
ALTER TABLE "project_section" ADD CONSTRAINT "project_section_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluation" ADD CONSTRAINT "evaluation_project_section_id_fkey" FOREIGN KEY ("project_section_id") REFERENCES "project_section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "explanation" ADD CONSTRAINT "explanation_evaluation_id_fkey" FOREIGN KEY ("evaluation_id") REFERENCES "evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation" ADD CONSTRAINT "recommendation_evaluation_id_fkey" FOREIGN KEY ("evaluation_id") REFERENCES "evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "action_item" ADD CONSTRAINT "action_item_recommendation_id_fkey" FOREIGN KEY ("recommendation_id") REFERENCES "recommendation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meta_evaluation" ADD CONSTRAINT "meta_evaluation_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_summary" ADD CONSTRAINT "analysis_summary_meta_evaluation_id_fkey" FOREIGN KEY ("meta_evaluation_id") REFERENCES "meta_evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_summary" ADD CONSTRAINT "ai_summary_meta_evaluation_id_fkey" FOREIGN KEY ("meta_evaluation_id") REFERENCES "meta_evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluation_feedback" ADD CONSTRAINT "evaluation_feedback_evaluation_id_fkey" FOREIGN KEY ("evaluation_id") REFERENCES "evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluation_feedback" ADD CONSTRAINT "evaluation_feedback_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
