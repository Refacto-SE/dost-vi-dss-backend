CREATE TABLE "training_data_legacy_backup_20260418" AS
TABLE "training_data";

ALTER TABLE "training_data"
DROP CONSTRAINT "training_data_project_section_id_fkey";

DELETE FROM "training_data";

ALTER TABLE "training_data"
DROP COLUMN "project_section_id",
DROP COLUMN "processed_text",
DROP COLUMN "repayment_success",
DROP COLUMN "added_at",
ADD COLUMN "project_id" UUID NOT NULL,
ADD COLUMN "profit_status" TEXT NOT NULL,
ADD COLUMN "organization_type" TEXT NOT NULL,
ADD COLUMN "enterprise_type" TEXT NOT NULL,
ADD COLUMN "years_operated" INTEGER NOT NULL,
ADD COLUMN "total_workers" INTEGER NOT NULL,
ADD COLUMN "ifund" DOUBLE PRECISION NOT NULL,
ADD COLUMN "total_project_cost" DOUBLE PRECISION NOT NULL,
ADD COLUMN "proponent_equity" DOUBLE PRECISION NOT NULL,
ADD COLUMN "marketing_aspect" TEXT NOT NULL,
ADD COLUMN "technological_aspect" TEXT NOT NULL,
ADD COLUMN "financial_aspect" TEXT NOT NULL,
ADD COLUMN "management_aspect" TEXT NOT NULL,
ADD COLUMN "socio_economic_aspect" TEXT NOT NULL,
ADD COLUMN "environmental_aspect" TEXT NOT NULL,
ADD COLUMN "marketing_label" "SuccessLabel",
ADD COLUMN "technological_label" "SuccessLabel",
ADD COLUMN "financial_label" "SuccessLabel",
ADD COLUMN "management_label" "SuccessLabel",
ADD COLUMN "socio_economic_label" "SuccessLabel",
ADD COLUMN "environmental_label" "SuccessLabel",
ADD COLUMN "project_status_snapshot" "ProjectStatus",
ADD COLUMN "repayment_rate_snapshot" DOUBLE PRECISION,
ADD COLUMN "included_in_training" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "included_in_training_at" TIMESTAMP(3),
ADD COLUMN "last_retrain_attempt_at" TIMESTAMP(3),
ADD COLUMN "last_retrain_error" TEXT,
ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "training_data_project_id_key" ON "training_data"("project_id");

ALTER TABLE "training_data"
ADD CONSTRAINT "training_data_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
