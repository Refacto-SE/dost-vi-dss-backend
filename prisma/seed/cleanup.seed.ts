import type { TransactionClient } from "../seed";

export async function cleanupSeedData(tx: TransactionClient): Promise<void> {
  console.log("🧹 Cleaning up existing seed data...");

  // Find existing seed projects
  const existingProjects = await tx.project.findMany({
    where: {
      project_title: {
        in: [
          "AI-Powered Agricultural Monitoring System",
          "Solar-Powered Community Water System",
        ],
      },
    },
    include: {
      project_sections: {
        include: {
          evaluations: {
            include: {
              explanations: true,
              recommendations: true,
            },
          },
        },
      },
    },
  });

  // Delete in proper order to avoid foreign key constraints
  for (const project of existingProjects) {
    for (const section of project.project_sections) {
      for (const evaluation of section.evaluations) {
        await tx.recommendation.deleteMany({
          where: { evaluation_id: evaluation.id },
        });
        await tx.explanation.deleteMany({
          where: { evaluation_id: evaluation.id },
        });
      }
      await tx.evaluation.deleteMany({
        where: { project_section_id: section.id },
      });
    }
    await tx.project_Section.deleteMany({
      where: { project_id: project.id },
    });
  }

  await tx.project.deleteMany({
    where: {
      project_title: {
        in: [
          "AI-Powered Agricultural Monitoring System",
          "Solar-Powered Community Water System",
        ],
      },
    },
  });

  // Now safe to delete model versions
  await tx.model_Version.deleteMany({
    where: {
      model_name: {
        in: [
          "technical_readiness_v1",
          "financial_capacity_v1",
          "organizational_readiness_v1",
        ],
      },
    },
  });

  console.log("✓ Cleaned up existing seed data");
}
