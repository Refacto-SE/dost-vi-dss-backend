import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  DashboardStatsDto,
  MonthlySuccessRateDto,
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

      grouped[month].success_rates.push(p.overall_success_score);
    });

    const monthlySuccessRate = Object.entries(grouped).map(([month, data]) => ({
      month,
      average_success_rate: average(data.success_rates),
    }));

    return monthlySuccessRate;
  }
}
