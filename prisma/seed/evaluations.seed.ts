import type { TransactionClient } from "../seed";
import type {
  Project_Section,
  Model_Version,
  Section,
  User,
} from "../../src/generated/prisma/client";

export async function seedEvaluations(
  tx: TransactionClient,
  evalProjectSections: Project_Section[],
  models: {
    technicalModel: Model_Version;
    financialModel: Model_Version;
    organizationalModel: Model_Version;
  },
  sections: {
    technicalSection: Section;
    financialSection: Section;
    organizationalSection: Section;
  },
  evaluator: User,
): Promise<void> {
  console.log("🎯 Creating sample evaluations...");

  for (const projectSection of evalProjectSections) {
    const evaluation = await tx.evaluation.create({
      data: {
        project_section_id: projectSection.id,
        model_version_id:
          projectSection.section_id === sections.technicalSection.id
            ? models.technicalModel.id
            : projectSection.section_id === sections.financialSection.id
              ? models.financialModel.id
              : models.organizationalModel.id,
        evaluator_id: evaluator.id,
        success_score: 70 + Math.random() * 20, // Random score 70-90
      },
    });

    const sectionName =
      projectSection.section_id === sections.technicalSection.id
        ? sections.technicalSection.name
        : projectSection.section_id === sections.financialSection.id
          ? sections.financialSection.name
          : sections.organizationalSection.name;

    // Create explanation
    await tx.explanation.create({
      data: {
        evaluation_id: evaluation.id,
        summary: `Evaluation summary for ${sectionName} section`,
        reasoning:
          "Based on comprehensive analysis of submitted documents, the project demonstrates strong alignment with evaluation criteria.",
        factors: JSON.stringify([
          "Strong technical capability demonstrated",
          "Adequate budget allocation",
          "Experienced team composition",
          "Clear implementation timeline",
          "Good risk mitigation strategies",
        ]),
      },
    });

    // Create recommendation
    await tx.recommendation.create({
      data: {
        evaluation_id: evaluation.id,
        summary: `Recommendation for ${sectionName} section`,
        action_items: JSON.stringify([
          "Strengthen monitoring and evaluation framework",
          "Add contingency plans for identified risks",
          "Clarify roles and responsibilities in implementation team",
          "Enhance budget breakdown for major expenses",
        ]),
      },
    });
  }

  console.log("✓ Created evaluations with explanations and recommendations");
}
