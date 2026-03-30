import type { TransactionClient } from "../seed";
import type {
  Project_Section,
  Model_Version,
  Section,
  User,
} from "../../src/generated/prisma/client";
import { SectionClassification } from "../../src/generated/prisma/enums";

const SAMPLE_CLASSIFICATIONS: SectionClassification[] = [
  SectionClassification.Low,
  SectionClassification.Medium,
  SectionClassification.High,
];

export async function seedEvaluations(
  tx: TransactionClient,
  evaluatedProject: { id: string },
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

  // Create MetaEvaluation for the project
  const metaEval = await tx.metaEvaluation.create({
    data: {
      project_id: evaluatedProject.id,
      overall_success_rate: 78.5,
      overall_confidence: 85.0,
      status_label: "Recommended for Approval",
    },
  });

  // Create AnalysisSummary
  await tx.analysisSummary.create({
    data: {
      meta_evaluation_id: metaEval.id,
      strengths:
        "Strong technical foundation with experienced team. Adequate financial backing and clear implementation roadmap. Good alignment with community needs.",
      areas_for_attention:
        "Timeline may need adjustment for procurement phase. Risk mitigation strategies could be strengthened for supply chain disruptions.",
      market_assessment:
        "Growing demand for renewable energy solutions in rural communities. Competitive advantage through innovative solar-water integration technology.",
    },
  });

  // Create AISummary
  await tx.aISummary.create({
    data: {
      meta_evaluation_id: metaEval.id,
      content:
        "Based on comprehensive analysis, this project demonstrates strong potential with solid technical and financial fundamentals. Key strengths include experienced team, adequate budget allocation, and clear implementation timeline. Minor adjustments recommended for timeline and risk management before final approval.",
    },
  });

  // Create evaluations for each section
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
        classification:
          SAMPLE_CLASSIFICATIONS[
            Math.floor(Math.random() * SAMPLE_CLASSIFICATIONS.length)
          ],
        confidence_score: 80 + Math.random() * 15, // Random confidence 80-95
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
        reasoning: `Based on comprehensive analysis of submitted documents for ${sectionName}, the project demonstrates strong alignment with evaluation criteria. Technical specifications are well-defined, and the proposed approach is feasible given available resources.`,
        key_insights: `Key strengths: Experienced team, adequate budget allocation, clear timeline. Areas for improvement: Risk mitigation strategies could be enhanced, contingency plans need more detail.`,
      },
    });

    // Determine category based on section
    const category =
      projectSection.section_id === sections.technicalSection.id
        ? "Technical"
        : projectSection.section_id === sections.financialSection.id
          ? "Financial"
          : "Team";

    // Create recommendation
    const recommendation = await tx.recommendation.create({
      data: {
        evaluation_id: evaluation.id,
        category: category,
        impact_level: "High Impact",
        title: `Strengthen ${sectionName} Implementation`,
        description: `To enhance project success in the ${sectionName} dimension, focus on strengthening key areas identified during evaluation. This will improve overall project viability and reduce implementation risks.`,
        display_order: 1,
      },
    });

    // Create action items for the recommendation
    await tx.actionItem.createMany({
      data: [
        {
          recommendation_id: recommendation.id,
          description:
            "Strengthen monitoring and evaluation framework with clear KPIs",
          display_order: 1,
        },
        {
          recommendation_id: recommendation.id,
          description:
            "Add detailed contingency plans for identified risks and mitigation strategies",
          display_order: 2,
        },
        {
          recommendation_id: recommendation.id,
          description:
            "Clarify roles and responsibilities in implementation team structure",
          display_order: 3,
        },
        {
          recommendation_id: recommendation.id,
          description:
            "Enhance budget breakdown for major expenses with detailed cost estimates",
          display_order: 4,
        },
      ],
    });
  }

  console.log(
    "✓ Created evaluations with meta evaluation, analysis, AI summary, explanations, recommendations, and action items",
  );
}
