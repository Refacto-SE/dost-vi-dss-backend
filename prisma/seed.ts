import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as dotenv from "dotenv";
import * as dotenvExpand from "dotenv-expand";

// Transaction client type
export type TransactionClient = Prisma.TransactionClient;

// Import seed modules
import { seedUsers } from "./seed/users.seed";
import { seedSections } from "./seed/sections.seed";
import { seedModelVersions } from "./seed/model-versions.seed";
import { seedProponents } from "./seed/proponents.seed";
import { seedProjects } from "./seed/projects.seed";
import { seedEvaluations } from "./seed/evaluations.seed";
import { seedSystemSettings } from "./seed/system-settings.seed";
import { cleanupSeedData } from "./seed/cleanup.seed";

// Load and expand environment variables
const myEnv = dotenv.config();
dotenvExpand.expand(myEnv);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting database seeding...");

  await prisma.$transaction(
    async (tx) => {
      // 1. Create users
      const { evaluator } = await seedUsers(tx);

      // 2. Create sections
      const sections = await seedSections(tx);

      // 3. Cleanup existing seed data
      await cleanupSeedData(tx);

      // 4. Seed system settings
      await seedSystemSettings(tx);

      // 5. Create model versions
      const models = await seedModelVersions(tx, sections);

      // 6. Create proponents
      const proponents = await seedProponents(tx);

      // 7. Create projects
      const { evaluatedProject, evalProjectSections } = await seedProjects(
        tx,
        proponents,
        sections,
      );

      // 8. Create evaluations (meta, analysis, sections)
      await seedEvaluations(
        tx,
        evaluatedProject,
        evalProjectSections,
        models,
        sections,
        evaluator,
      );
    },
    {
      maxWait: 10000, // 10 seconds max wait to connect
      timeout: 30000, // 30 seconds timeout
    },
  );

  console.log("\n✅ Database seeding completed successfully!");
  console.log("\n📝 Summary:");
  console.log(`   - Users: 2 (test.admin@mail.com, test.evaluator@mail.com)`);
  console.log(`   - Passwords: admin123, evaluator123`);
  console.log(`   - Sections: 3 evaluation dimensions`);
  console.log(`   - Model Versions: 3 active models`);
  console.log(`   - Projects: 2 (1 pending, 1 evaluated)`);
  console.log(`   - Proponents: 2`);
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
