-- AlterTable
ALTER TABLE "user" ADD COLUMN     "password_change_deadline_at" TIMESTAMP(3),
ADD COLUMN     "password_must_change" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "temporary_password_issued_at" TIMESTAMP(3);
