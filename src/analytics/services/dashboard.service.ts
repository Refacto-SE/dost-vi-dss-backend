import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import { DashboardStatsDto } from "@/analytics/dto/dashboard-stats.dto";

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
}
