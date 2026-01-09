import { Injectable, Logger } from "@nestjs/common";
import { MLResponseDto } from "../../ml-client/dto/ml-response.dto";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * Handles storage of evaluation results (evaluation + explanation + recommendation).
 * Creates the full evaluation record in a coordinated way.
 */
@Injectable()
export class EvaluationStorageService {
  private readonly logger = new Logger(EvaluationStorageService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Stores evaluation results for all sections from ML response.
   * Returns all created records with section names for response mapping.
   */
  async storeEvaluationResults(
    projectId: string,
    evaluatorId: string,
    mlResponse: MLResponseDto,
    projectSectionMap: Map<string, string>, // section_id → project_section_id
    modelVersionMap: Map<string, string>, // section_id → model_version_id
  ): Promise<
    Array<{
      evaluation: { id: string; success_score: number };
      explanation: {
        id: string;
        summary: string;
        reasoning: string;
        factors: string;
      };
      recommendation: { id: string; summary: string; action_items: string };
      section_name: string;
    }>
  > {
    return await this.prisma.$transaction(async (tx) => {
      const results: Array<{
        evaluation: { id: string; success_score: number };
        explanation: {
          id: string;
          summary: string;
          reasoning: string;
          factors: string;
        };
        recommendation: { id: string; summary: string; action_items: string };
        section_name: string;
      }> = [];

      for (const sectionEval of mlResponse.section_evaluations) {
        const projectSectionId = projectSectionMap.get(sectionEval.section_id);
        const modelVersionId = modelVersionMap.get(sectionEval.section_id);

        if (!projectSectionId) {
          this.logger.warn(
            `Project section not found for section ${sectionEval.section_id}`,
          );
          continue;
        }

        if (!modelVersionId) {
          this.logger.warn(
            `No active model version for section ${sectionEval.section_id}`,
          );
          continue;
        }

        // Create evaluation
        const evaluation = await tx.evaluation.create({
          data: {
            project_section_id: projectSectionId,
            model_version_id: modelVersionId,
            evaluator_id: evaluatorId,
            success_score: sectionEval.success_score,
          },
        });

        // Create explanation
        const explanation = await tx.explanation.create({
          data: {
            evaluation_id: evaluation.id,
            summary: sectionEval.explanation.summary,
            reasoning: sectionEval.explanation.reasoning,
            factors: JSON.stringify(sectionEval.explanation.factors),
          },
        });

        // Create recommendation
        const recommendation = await tx.recommendation.create({
          data: {
            evaluation_id: evaluation.id,
            summary: sectionEval.recommendation.summary,
            action_items: JSON.stringify(
              sectionEval.recommendation.action_items,
            ),
          },
        });

        results.push({
          evaluation: {
            id: evaluation.id,
            success_score: evaluation.success_score,
          },
          explanation: {
            id: explanation.id,
            summary: explanation.summary,
            reasoning: explanation.reasoning,
            factors: explanation.factors,
          },
          recommendation: {
            id: recommendation.id,
            summary: recommendation.summary,
            action_items: recommendation.action_items,
          },
          section_name: sectionEval.section_name,
        });
      }

      this.logger.log(
        `Stored evaluation results for project ${projectId}: ${results.length} sections`,
      );
      return results;
    });
  }
}
