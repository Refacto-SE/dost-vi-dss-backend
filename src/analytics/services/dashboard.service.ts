import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  DashboardAnalyticsDto,
  DashboardStatsDto,
  MonthlySuccessRateDto,
  RecentEvaluationsDto,
  TopSuccessFactorsDto,
} from "@/analytics/dto/dashboard-stats.dto";
import { average } from "@/analytics/utils";
import { SUCCESS_THRESHOLD } from "@/analytics/constants";

/**
 * Service for dashboard statistics.
 * Handles aggregation and calculation of dashboard metrics.
 */
@Injectable()
export class DashboardService {
  constructor(private repo: AnalyticsRepository) {}

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(): Promise<DashboardStatsDto> {
    const counts = await this.repo.getDashboardCounts();

    const dto: DashboardStatsDto = {
      total_projects: counts.total,
      evaluated_projects: counts.evaluated,
      successful_projects: counts.successful,
      average_success_rate: counts.averageSuccessRate,
    };

    return dto;
  }

  async getMonthlySuccessRates(): Promise<MonthlySuccessRateDto[]> {
    const projects = await this.repo.getMonthlySuccessRate();

    const getMonthKey = (dateString: string) => {
      const d = new Date(dateString);
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    };

    const grouped: Record<string, { success_rates: number[] }> = {};

    projects.forEach((p) => {
      const month = getMonthKey(p.created_at.toISOString());

      if (!grouped[month]) {
        grouped[month] = { success_rates: [] };
      }

      if (p.meta_evaluation?.overall_success_rate != null) {
        grouped[month].success_rates.push(
          p.meta_evaluation.overall_success_rate,
        );
      }
    });

    const monthlySuccessRate = Object.entries(grouped).map(([month, data]) => ({
      month,
      average_success_rate: average(data.success_rates),
    }));

    return monthlySuccessRate;
  }

  async getRecentEvaluations(): Promise<RecentEvaluationsDto[]> {
    const projects = await this.repo.getRecentEvaluations();

    const determineStatus = (successRate?: number): string => {
      if (successRate == null) return "Pending";
      else if (successRate >= SUCCESS_THRESHOLD) return "Successful";
      return "At Risk";
    };

    const recentEvaluations: RecentEvaluationsDto[] = projects.map((p) => ({
      project_id: p.id,
      project_title: p.project_title,
      proponent: p.proponent?.name ?? "Unknown",
      created_at: p.created_at.toISOString(),
      success_rate: p.meta_evaluation?.overall_success_rate ?? null,
      evaluation_status: determineStatus(
        p.meta_evaluation?.overall_success_rate,
      ),
    }));

    return recentEvaluations;
  }

  async getTopSuccessFactors(): Promise<TopSuccessFactorsDto[]> {
    const factors = await this.repo.getTopSuccessFactors();

    const grouped: Record<string, number[]> = {};

    factors.forEach((f) => {
      const factorName = f.project_section.section.name;
      const score = f.success_score;

      if (!factorName || score == null) return;

      if (!grouped[factorName]) {
        grouped[factorName] = [];
      }

      grouped[factorName].push(score);
    });

    return Object.entries(grouped).map(([factor, score]) => ({
      factor,
      impact_score: average(score),
    }));
  }

  async getDashboardAnalytics(): Promise<DashboardAnalyticsDto[]> {
    const projects = await this.repo.getDashboardAnalytics();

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
