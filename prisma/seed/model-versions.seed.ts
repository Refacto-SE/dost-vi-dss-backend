import type { TransactionClient } from "../seed";
import type { Section, Model_Version } from "../../src/generated/prisma/client";

export async function seedModelVersions(
  tx: TransactionClient,
  sections: {
    technicalSection: Section;
    financialSection: Section;
    organizationalSection: Section;
  },
): Promise<{
  technicalModel: Model_Version;
  financialModel: Model_Version;
  organizationalModel: Model_Version;
}> {
  console.log("🤖 Creating model versions...");

  const technicalModel = await tx.model_Version.create({
    data: {
      section_id: sections.technicalSection.id,
      model_name: "technical_readiness_v1",
      version_tag: "v1.0.0",
      is_active: true,
      storage_path: "/models/technical_readiness_v1.pkl",
    },
  });

  const financialModel = await tx.model_Version.create({
    data: {
      section_id: sections.financialSection.id,
      model_name: "financial_capacity_v1",
      version_tag: "v1.0.0",
      is_active: true,
      storage_path: "/models/financial_capacity_v1.pkl",
    },
  });

  const organizationalModel = await tx.model_Version.create({
    data: {
      section_id: sections.organizationalSection.id,
      model_name: "organizational_readiness_v1",
      version_tag: "v1.0.0",
      is_active: true,
      storage_path: "/models/organizational_readiness_v1.pkl",
    },
  });

  console.log("✓ Created 3 active model versions");

  return { technicalModel, financialModel, organizationalModel };
}
