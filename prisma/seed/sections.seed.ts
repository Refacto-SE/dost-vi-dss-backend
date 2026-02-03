import type { TransactionClient } from "../seed";
import type { Section } from "../../src/generated/prisma/client";

export async function seedSections(tx: TransactionClient): Promise<{
  technicalSection: Section;
  financialSection: Section;
  organizationalSection: Section;
  managementSection: Section;
  socioEconomicSection: Section;
  environmentalSection: Section;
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
      display_order: 1,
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
      display_order: 2,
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
      display_order: 3,
    },
  });

  const managementSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440004" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440004",
      name: "Management Capability",
      description:
        "Assesses leadership quality, decision-making processes, and strategic planning capabilities",
      display_order: 4,
    },
  });

  const socioEconomicSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440005" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440005",
      name: "Socio-Economic Impact",
      description:
        "Evaluates potential social benefits, economic contributions, and community development impact",
      display_order: 5,
    },
  });

  const environmentalSection = await tx.section.upsert({
    where: { id: "550e8400-e29b-41d4-a716-446655440006" },
    update: {},
    create: {
      id: "550e8400-e29b-41d4-a716-446655440006",
      name: "Environmental and Health Impact & Gender Sensitivity",
      description:
        "Assesses environmental sustainability, health and safety considerations, and gender inclusivity",
      display_order: 6,
    },
  });

  console.log("✓ Created 6 sections");

  return {
    technicalSection,
    financialSection,
    organizationalSection,
    managementSection,
    socioEconomicSection,
    environmentalSection,
  };
}
