import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  DashboardStatsDto,
  MonthlySuccessRateDto,
  MonthlyUpdates,
  RecentEvaluations,
  TopSuccessFactors,
} from "@/analytics/dto/dashboard-stats.dto";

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
      graduated_projects: counts.graduated,
      in_progress_projects: counts.inProgress,
      evaluation_rate:
        counts.total > 0 ? (counts.evaluated / counts.total) * 100 : 0,
    };

    return dto;
  }

  async getMonthlySuccessRates(): Promise<MonthlySuccessRateDto[]> {
    const projects = await this.repo.getMonthlySuccessRate();

    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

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

  async getRecentEvaluations(): Promise<RecentEvaluations[]> {
    const projects = await this.repo.getRecentEvaluations();

    const sortedEvaluations = projects.sort(
      (a, b) => b.created_at.getTime() - a.created_at.getTime(),
    );

    const determineStatus = (successRate?: number): string => {
      if (successRate == null) return "Not Evaluated";
      if (successRate >= 75) return "Successful";
      if (successRate <= 74) return "At Risk";
      return "Pending";
    };

    const recentFiveEvaluations = sortedEvaluations.slice(0, 5);

    const recentEvaluations: RecentEvaluations[] = recentFiveEvaluations.map(
      (p) => ({
        project_title: p.project_title,
        proponent: p.proponent.name,
        created_at: p.created_at.toISOString(),
        success_rate: p.meta_evaluation?.overall_success_rate ?? null,
        evaluation_status: determineStatus(
          p.meta_evaluation?.overall_success_rate,
        ),
      }),
    );

    return recentEvaluations;
  }

  async getMonthlyUpdates(): Promise<MonthlyUpdates> {
    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const updates = await this.repo.getMonthlyUpdates();

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const previousMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const previousMonth = previousMonthDate.getMonth();
    const previousYear = previousMonthDate.getFullYear();

    const currentMonthScores: number[] = [];
    const previousMonthScores: number[] = [];

    let projectsAddedThisMonth = 0;

    updates.forEach((update) => {
      const d = new Date(update.created_at);
      const successRate = update.meta_evaluation?.overall_success_rate;

      const isCurrentMonth =
        d.getMonth() === currentMonth && d.getFullYear() === currentYear;

      const isPreviousMonth =
        d.getMonth() === previousMonth && d.getFullYear() === previousYear;

      if (isCurrentMonth) {
        projectsAddedThisMonth++;
        if (successRate != null) {
          currentMonthScores.push(successRate);
        }
      }

      if (isPreviousMonth && successRate != null) {
        previousMonthScores.push(successRate);
      }
    });

    if (previousMonthScores.length === 0 || currentMonthScores.length === 0) {
      return {
        success_rate_change: null,
        projects_added: projectsAddedThisMonth,
      };
    }

    const currentAvg = average(currentMonthScores);
    const previousAvg = average(previousMonthScores);

    const percentChange =
      previousAvg === 0
        ? null
        : ((currentAvg - previousAvg) / previousAvg) * 100;

    return {
      success_rate_change: percentChange,
      projects_added: projectsAddedThisMonth,
    };
  }

  async getTopSuccessFactors(): Promise<TopSuccessFactors[]> {
    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const factors = await this.repo.getTopSuccessFactors();

    const grouped: Record<string, number[]> = {};

    factors.forEach((f) => {
      const factorName = f.project_section.section.name;
      const score = f.success_score;

      if (score != null) {
        if (!grouped[factorName]) {
          grouped[factorName] = [];
        }

        grouped[factorName].push(score);
      }
    });

    return Object.entries(grouped).map(([factor, impact_score]) => ({
      factor,
      impact_score: average(impact_score),
    }));
  }
}
