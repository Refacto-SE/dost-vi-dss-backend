/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `proponent` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "proponent_email_key" ON "proponent"("email");
