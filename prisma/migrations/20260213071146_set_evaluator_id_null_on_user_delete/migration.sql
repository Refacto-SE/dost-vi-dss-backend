-- DropForeignKey
ALTER TABLE "evaluation" DROP CONSTRAINT "evaluation_evaluator_id_fkey";

-- AlterTable
ALTER TABLE "evaluation" ALTER COLUMN "evaluator_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "evaluation" ADD CONSTRAINT "evaluation_evaluator_id_fkey" FOREIGN KEY ("evaluator_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
