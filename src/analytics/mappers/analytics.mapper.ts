import { EvaluatedProjectSummaryDto } from "@/analytics/dto/evaluated-project-summary.dto";
import { RecommendationDataDto } from "@/analytics/dto/project-recommendations.dto";
import { ProjectStatus } from "@/generated/prisma/enums";

/**
 * Mapper for analytics data transformations.
 * Handles pure data transformations without business logic.
 */
export class AnalyticsMapper {
  /**
   * Map project data to summary DTO
   */
  static toEvaluatedProjectSummary(project: {
    id: string;
    project_title: string;
    budget: number | null;
    duration_months: number | null;
    sector: string | null;
    status: string;
    prediction_summary: string | null;
    created_at: Date;
    overall_success_score: number;
    proponent: { name: string };
    project_sections: Array<{
      evaluations: Array<{
        evaluated_at: Date;
        success_score: number;
      }>;
    }>;
  }): EvaluatedProjectSummaryDto {
    const latestEvaluation = project.project_sections
      .flatMap((ps) => ps.evaluations)
      .sort((a, b) => b.evaluated_at.getTime() - a.evaluated_at.getTime())[0];

    const dto: EvaluatedProjectSummaryDto = {
      project_id: project.id,
      project_title: project.project_title,
      proponent: project.proponent.name,
      evaluation_date: latestEvaluation?.evaluated_at || project.created_at,
      budget: project.budget,
      duration_months: project.duration_months,
      predicted_success_rate: project.overall_success_score,
      sector: project.sector,
      status: project.status as ProjectStatus,
      prediction_summary: project.prediction_summary,
      last_updated: latestEvaluation?.evaluated_at || project.created_at,
    } as EvaluatedProjectSummaryDto;

    return dto;
  }

  /**
   * Map recommendation data to DTO
   */
  static toRecommendationData(
    sectionName: string,
    recommendation: {
      summary: string;
      action_items: string;
    },
    successScore: number,
  ): RecommendationDataDto {
    // Parse action items from JSON string
    const actionItems = JSON.parse(recommendation.action_items) as string[];

    // Split summary into title and body
    const summaryParts = recommendation.summary.split(". ");
    const title = summaryParts[0];
    const body = summaryParts.slice(1).join(". ");

    const dto: RecommendationDataDto = {
      section_name: sectionName,
      summary: {
        title,
        body: body || recommendation.summary,
      },
      action_items: actionItems,
      severity: this.determineSeverity(successScore),
    } as RecommendationDataDto;

    return dto;
  }

  /**
   * Determine severity based on success score
   */
  private static determineSeverity(score: number): string {
    if (score < 50) return "CRITICAL";
    if (score < 70) return "MODERATE";
    return "MINOR";
  }
}
