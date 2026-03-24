-- AlterTable
ALTER TABLE "user"
DROP COLUMN "isVerified",
DROP COLUMN "verificationToken",
DROP COLUMN "verificationTokenExpiresAt";
