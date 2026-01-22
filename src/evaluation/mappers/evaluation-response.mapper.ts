import {
  EvaluationResponseDto,
  ProponentInfo,
  SectionResult,
} from "@/evaluation/dto/evaluation-response.dto";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";
import { User } from "@/generated/prisma/client";

/**
 * Pure transformation from evaluation results to API response DTO.
 */
interface EvaluationStorageResult {
  evaluation: {
    id: string;
    success_score: number;
  };
  explanation: {
    id: string;
    summary: string;
    reasoning: string;
    factors: string; // JSON stringified in DB
  };
  recommendation: {
    id: string;
    summary: string;
    action_items: string; // JSON stringified in DB
  };
  section_name: string;
}

export class EvaluationResponseMapper {
  static toResponseDto(
    project: {
      id: string;
      project_title: string;
      budget: number;
      duration_months: number;
      sector: string | null;
      proponent: {
        id: string;
        name: string;
        email: string;
        contact_number: string;
      };
    },
    evaluator: User,
    mlResponse: MLResponseDto,
    evaluationResults: EvaluationStorageResult[],
  ): EvaluationResponseDto {
    const proponent: ProponentInfo = {
      id: project.proponent.id,
      name: project.proponent.name,
      email: project.proponent.email,
      contact_number: project.proponent.contact_number,
    };

    const sectionResults: SectionResult[] = evaluationResults.map((result) => ({
      evaluation_id: result.evaluation.id,
      section_name: result.section_name,
      success_score: result.evaluation.success_score,
      explanation: {
        id: result.explanation.id,
        summary: result.explanation.summary,
        reasoning: result.explanation.reasoning,
        factors: JSON.parse(result.explanation.factors) as string[],
      },
      recommendation: {
        id: result.recommendation.id,
        summary: result.recommendation.summary,
        action_items: JSON.parse(
          result.recommendation.action_items,
        ) as string[],
      },
    }));

    const dto: EvaluationResponseDto = {
      project_id: project.id,
      project_title: project.project_title,
      overall_success_score: mlResponse.overall_success_score,
      prediction_summary: mlResponse.prediction_summary,
      evaluated_at: new Date(),
      budget: project.budget,
      duration_months: project.duration_months,
      sector: project.sector || undefined,
      evaluator: {
        id: evaluator.id,
        name: evaluator.name,
        email: evaluator.email,
      },
      proponent,
      section_results: sectionResults,
    } as EvaluationResponseDto;

    return dto;
  }
}
