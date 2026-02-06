import { Injectable } from "@nestjs/common";
import { DashboardService } from "@/analytics/services";
import { DashboardAnalyticsDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(private dashboardService: DashboardService) {}

  /**
   * Get dashboard analytics
   */
  async getDashboardAnalytics(): Promise<DashboardAnalyticsDto> {
    const [
      dashboardStats,
      monthlyUpdates,
      monthlySuccessRates,
      topSuccessFactors,
      recentEvaluations,
    ] = await Promise.all([
      this.dashboardService.getDashboardStats(),
      this.dashboardService.getMonthlyUpdates(),
      this.dashboardService.getMonthlySuccessRates(),
      this.dashboardService.getTopSuccessFactors(),
      this.dashboardService.getRecentEvaluations(),
    ]);

    return {
      dashboard_stats: dashboardStats,
      monthly_updates: monthlyUpdates,
      monthly_success_rate: monthlySuccessRates,
      top_success_factors: topSuccessFactors,
      recent_evaluations: recentEvaluations,
    };
  }
}
