import * as bcrypt from "bcrypt";
import type { TransactionClient } from "../seed";
import type { User } from "../../src/generated/prisma/client";

export async function seedUsers(
  tx: TransactionClient,
): Promise<{ admin: User; evaluator: User }> {
  console.log("👤 Creating users...");

  const adminPassword = await bcrypt.hash("admin123", 10);
  const evaluatorPassword = await bcrypt.hash("evaluator123", 10);

  const admin = await tx.user.upsert({
    where: { email: "admin@dost.gov.ph" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@dost.gov.ph",
      password_hash: adminPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const evaluator = await tx.user.upsert({
    where: { email: "evaluator@dost.gov.ph" },
    update: {},
    create: {
      name: "Evaluator User",
      email: "evaluator@dost.gov.ph",
      password_hash: evaluatorPassword,
      role: "EVALUATOR",
      status: "ACTIVE",
    },
  });

  console.log(`✓ Created users: ${admin.email}, ${evaluator.email}`);

  return { admin, evaluator };
}
