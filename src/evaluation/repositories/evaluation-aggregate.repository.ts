import { Injectable } from "@nestjs/common";
import { Prisma } from "@/generated/prisma/client";
import {
  MetaEvaluationDto,
  AnalysisSummaryDto,
  SectionEvaluationDto,
} from "@/ml-client/dto/ml-response.dto";

/**
 * Data structure for creating evaluation aggregate
 */
export interface CreateEvaluationAggregateData {
  projectId: string;
  evaluatorId: string;
  metaEvaluation: Omit<MetaEvaluationDto, "recommendationSummary">;
  analysisSummary: AnalysisSummaryDto;
  aiSummary: {
    content: string;
  };
  sections: SectionEvaluationDto[];
}

/**
 * Aggregate Repository for Evaluation Domain.
 * Handles creation of the complete evaluation aggregate including:
 * - MetaEvaluation
 * - AnalysisSummary
 * - AISummary
 * - ProjectSections with Evaluations
 * - Explanations
 * - Recommendations with ActionItems
 * - ModelVersions
 *
 * This aggregate is always created together, so we handle it as a unit.
 */
@Injectable()
export class EvaluationAggregateRepository {
  /**
   * Create complete evaluation aggregate within a transaction.
   * All entities are created atomically - if any fails, all roll back.
   */
  async createEvaluationAggregate(
    data: CreateEvaluationAggregateData,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    // Create MetaEvaluation
    const metaEval = await tx.metaEvaluation.create({
      data: {
        project_id: data.projectId,
        overall_success_rate: data.metaEvaluation.overall_success_rate,
        overall_confidence: data.metaEvaluation.overall_confidence,
        status_label: data.metaEvaluation.status_label,
      },
    });

    // Create AnalysisSummary
    await tx.analysisSummary.create({
      data: {
        meta_evaluation_id: metaEval.id,
        strengths: data.analysisSummary.strengths,
        areas_for_attention: data.analysisSummary.areas_for_attention,
        market_assessment: data.analysisSummary.market_assessment,
      },
    });

    // Create AISummary
    await tx.aISummary.create({
      data: {
        meta_evaluation_id: metaEval.id,
        content: data.aiSummary.content,
      },
    });

    // Process each section
    for (const sectionData of data.sections) {
      // Create project_section link
      const projectSection = await tx.project_Section.create({
        data: {
          project_id: data.projectId,
          section_id: sectionData.section_id,
        },
      });

      // Get or create model version
      let modelVersion = await tx.model_Version.findFirst({
        where: {
          section_id: sectionData.section_id,
          model_name: sectionData.model_version.model_name,
          version_tag: sectionData.model_version.version_tag,
        },
      });

      if (!modelVersion) {
        modelVersion = await tx.model_Version.create({
          data: {
            section_id: sectionData.section_id,
            model_name: sectionData.model_version.model_name,
            version_tag: sectionData.model_version.version_tag,
            storage_path: sectionData.model_version.storage_path,
            is_active: true,
          },
        });
      }

      // Create Evaluation
      const evaluation = await tx.evaluation.create({
        data: {
          project_section_id: projectSection.id,
          model_version_id: modelVersion.id,
          evaluator_id: data.evaluatorId,
          classification: sectionData.classification,
          confidence_score: sectionData.confidence_score,
        },
      });

      // Create Explanation
      await tx.explanation.create({
        data: {
          evaluation_id: evaluation.id,
          reasoning: sectionData.explanation.reasoning,
          key_insights: sectionData.explanation.key_insights,
        },
      });

      // Create Recommendation with ActionItems
      if (sectionData.recommendations.length > 0) {
        const primaryRec = sectionData.recommendations[0];
        const recommendation = await tx.recommendation.create({
          data: {
            evaluation_id: evaluation.id,
            category: primaryRec.category,
            impact_level: primaryRec.impact_level,
            title: primaryRec.title,
            description: primaryRec.description,
            display_order: primaryRec.display_order,
          },
        });

        // Create all action items from all recommendations with correct global ordering
        let globalOrder = 1;
        const allActionItems = sectionData.recommendations.flatMap((rec) =>
          rec.action_items.map((item) => ({
            recommendation_id: recommendation.id,
            description: item.description,
            display_order: globalOrder++,
          })),
        );

        if (allActionItems.length > 0) {
          await tx.actionItem.createMany({
            data: allActionItems,
          });
        }
      }
    }
  }
}
