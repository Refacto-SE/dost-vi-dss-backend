import { Injectable, NotFoundException } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import { AnalyticsMapper } from "@/analytics/mappers";
import { ProjectRecommendationsDto } from "@/analytics/dto/project-recommendations.dto";

/**
 * Service for project recommendations.
 * Handles recommendation data retrieval and formatting.
 */
@Injectable()
export class RecommendationsService {
  constructor(private repo: AnalyticsRepository) {}

  /**
   * Get recommendations for a specific project
   */
  async getProjectRecommendations(
    projectId: string,
  ): Promise<ProjectRecommendationsDto> {
    const project = await this.repo.findProjectWithRecommendations(projectId);

    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    // Get latest evaluation date
    const evaluations = project.project_sections.flatMap(
      (ps) => ps.evaluations,
    );
    const latestEvaluation = evaluations.sort(
      (a, b) => b.evaluated_at.getTime() - a.evaluated_at.getTime(),
    )[0];

    // Format recommendations
    const recommendations = project.project_sections
      .filter((ps) => ps.evaluations.length > 0)
      .map((ps) => {
        const evaluation = ps.evaluations[0];
        const recommendation = evaluation.recommendations[0];

        return AnalyticsMapper.toRecommendationData(
          ps.section.name,
          recommendation,
          evaluation.success_score,
        );
      });

    // Group recommendations by severity
    const grouped: Record<string, typeof recommendations> = {
      CRITICAL: [],
      MODERATE: [],
      MINOR: [],
    };

    recommendations.forEach((rec) => {
      if (rec.severity && rec.severity in grouped) {
        grouped[rec.severity].push(rec);
      }
    });

    const dto: ProjectRecommendationsDto = {
      project_id: project.id,
      project_title: project.project_title,
      proponent: project.proponent.name,
      evaluation_date: latestEvaluation?.evaluated_at || project.created_at,
      predicted_success_rate: project.overall_success_score || 0,
      recommendations: {
        CRITICAL: {
          count: grouped.CRITICAL.length,
          items: grouped.CRITICAL,
        },
        MODERATE: {
          count: grouped.MODERATE.length,
          items: grouped.MODERATE,
        },
        MINOR: {
          count: grouped.MINOR.length,
          items: grouped.MINOR,
        },
      },
    };

    return dto;
  }
}
