import type { TransactionClient } from "../seed";
import type {
  Proponent,
  Section,
  Project,
  Project_Section,
} from "../../src/generated/prisma/client";

export async function seedProjects(
  tx: TransactionClient,
  proponents: { techInnovations: Proponent; greenEnergy: Proponent },
  sections: {
    technicalSection: Section;
    financialSection: Section;
    organizationalSection: Section;
  },
): Promise<{
  pendingProject: Project;
  evaluatedProject: Project;
  evalProjectSections: Project_Section[];
}> {
  console.log("📁 Creating sample projects...");

  // Create pending project
  const pendingProject = await tx.project.create({
    data: {
      proponent_id: proponents.techInnovations.id,
      project_title: "AI-Powered Agricultural Monitoring System",
      status: "INPROGRESS",
      budget: 750000,
      duration_months: 18,
      sector: "Agriculture",
      overall_success_score: 0,
    },
  });

  // Link pending project to sections
  console.log("🔗 Linking project sections...");
  await tx.project_Section.createMany({
    data: [
      {
        project_id: pendingProject.id,
        section_id: sections.technicalSection.id,
        created_at: new Date().toISOString(),
      },
      {
        project_id: pendingProject.id,
        section_id: sections.financialSection.id,
        created_at: new Date().toISOString(),
      },
      {
        project_id: pendingProject.id,
        section_id: sections.organizationalSection.id,
        created_at: new Date().toISOString(),
      },
    ],
  });

  // Create evaluated project
  console.log("📊 Creating evaluated project...");
  const evaluatedProject = await tx.project.create({
    data: {
      proponent_id: proponents.greenEnergy.id,
      project_title: "Solar-Powered Community Water System",
      status: "INPROGRESS",
      budget: 1200000,
      duration_months: 24,
      sector: "Renewable Energy",
      overall_success_score: 78.5,
      prediction_summary:
        "Project shows strong potential with solid technical foundation and adequate financial backing. Recommended for approval with minor adjustments to timeline.",
    },
  });

  // Link evaluated project to sections
  const evalProjectSections = await Promise.all([
    tx.project_Section.create({
      data: {
        project_id: evaluatedProject.id,
        section_id: sections.technicalSection.id,
        created_at: new Date().toISOString(),
      },
    }),
    tx.project_Section.create({
      data: {
        project_id: evaluatedProject.id,
        section_id: sections.financialSection.id,
        created_at: new Date().toISOString(),
      },
    }),
    tx.project_Section.create({
      data: {
        project_id: evaluatedProject.id,
        section_id: sections.organizationalSection.id,
        created_at: new Date().toISOString(),
      },
    }),
  ]);

  console.log("✓ Created 2 projects with sections");

  return { pendingProject, evaluatedProject, evalProjectSections };
}
