import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import { DashboardDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Service for dashboard page.
 * Handles data transformation to be sent to the frontend.
 */
@Injectable()
export class DashboardService {
  constructor(private repo: AnalyticsRepository) {}

  /**
   * Transform projects fetched to match DTO structure
   */

  async getDashboard(): Promise<DashboardDto[]> {
    const projects = await this.repo.getDashboard();

    const transformProjects = projects.map((project) => {
      const meta = project.meta_evaluation!;

      return {
        project_id: meta.project_id,
        project_title: project.project_title,
        proponent_name: project.proponent.name,
        sector: project.sector,
        success_score: meta.overall_success_rate,
        confidence_score: meta.overall_confidence,
        status_label: meta.status_label,
        evaluated_at: meta.evaluated_at.toISOString(),
        section_factors: project.project_sections.flatMap((project_section) =>
          project_section.evaluations.map((evaluation) => ({
            factor_name: evaluation.project_section.section.name,
            score: evaluation.success_score,
          })),
        ),
      };
    });

    return transformProjects;
  }
}
