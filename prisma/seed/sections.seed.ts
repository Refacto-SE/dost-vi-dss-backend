import type { TransactionClient } from "../seed";
import type { Section } from "../../src/generated/prisma/client";

export async function seedSections(tx: TransactionClient): Promise<{
  technicalSection: Section;
  financialSection: Section;
  organizationalSection: Section;
}> {
  console.log("📋 Creating sections...");

  const technicalSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440001" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440001",
      name: "Technical Readiness",
      description:
        "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
    },
  });

  const financialSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440002" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440002",
      name: "Financial Capacity",
      description:
        "Assesses budget adequacy, financial sustainability, and resource allocation efficiency",
    },
  });

  const organizationalSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440003" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440003",
      name: "Organizational Readiness",
      description:
        "Reviews organizational structure, team expertise, and management capabilities",
    },
  });

  console.log("✓ Created 3 sections");

  return { technicalSection, financialSection, organizationalSection };
}
