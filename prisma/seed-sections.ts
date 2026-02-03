import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as dotenv from "dotenv";
import * as dotenvExpand from "dotenv-expand";

// Load and expand environment variables
const myEnv = dotenv.config();
dotenvExpand.expand(myEnv);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function seedSections() {
  console.log("🌱 Seeding sections (static data)...");

  try {
    const sections = [
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        name: "Technical Readiness",
        description:
          "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
        display_order: 1,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440002",
        name: "Financial Capacity",
        description:
          "Assesses budget adequacy, financial sustainability, and resource allocation efficiency",
        display_order: 2,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440003",
        name: "Organizational Readiness",
        description:
          "Reviews organizational structure, team expertise, and management capabilities",
        display_order: 3,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440004",
        name: "Management Capability",
        description:
          "Assesses leadership quality, decision-making processes, and strategic planning capabilities",
        display_order: 4,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440005",
        name: "Socio-Economic Impact",
        description:
          "Evaluates potential social benefits, economic contributions, and community development impact",
        display_order: 5,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440006",
        name: "Environmental and Health Impact & Gender Sensitivity",
        description:
          "Assesses environmental sustainability, health and safety considerations, and gender inclusivity",
        display_order: 6,
      },
    ];

    for (const section of sections) {
      await prisma.section.upsert({
        where: { id: section.id },
        update: {
          name: section.name,
          description: section.description,
          display_order: section.display_order,
        },
        create: section,
      });
      console.log(`✓ Seeded section: ${section.name}`);
    }

    console.log("✅ Sections seeded successfully!");
    console.log(`📊 Total sections: ${sections.length}`);
  } catch (error) {
    console.error("❌ Error seeding sections:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

seedSections().catch((e) => {
  console.error(e);
  process.exit(1);
});
