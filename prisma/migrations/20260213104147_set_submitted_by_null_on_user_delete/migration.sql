-- DropForeignKey
ALTER TABLE "evaluation_feedback" DROP CONSTRAINT "evaluation_feedback_submitted_by_fkey";

-- AlterTable
ALTER TABLE "evaluation_feedback" ALTER COLUMN "submitted_by" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "evaluation_feedback" ADD CONSTRAINT "evaluation_feedback_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
