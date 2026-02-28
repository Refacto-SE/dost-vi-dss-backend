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
    where: { email: "test.admin@mail.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "test.admin@mail.com",
      password_hash: adminPassword,
      role: "ADMIN",
      status: "ACTIVE",
      office: "DOST Regional Office",
      position: "Senior Science Research Specialist",
    },
  });

  const evaluator = await tx.user.upsert({
    where: { email: "test.evaluator@mail.com" },
    update: {},
    create: {
      name: "Evaluator User",
      email: "test.evaluator@mail.com",
      password_hash: evaluatorPassword,
      role: "EVALUATOR",
      status: "ACTIVE",
      office: "DOST Regional Office",
      position: "Senior Science Research Specialist",
    },
  });

  console.log(`✓ Created users: ${admin.email}, ${evaluator.email}`);

  return { admin, evaluator };
}
