import { Injectable } from "@nestjs/common";
import { DashboardService } from "@/analytics/services";
import { DashboardAnalyticsDto } from "@/analytics/dto/dashboard-stats.dto";
import { ReportsService } from "@/analytics/services";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private dashboardService: DashboardService,
    private reportsService: ReportsService,
  ) {}

  /**
   * Get dashboard analytics
   */
  async getDashboardAnalytics(): Promise<DashboardAnalyticsDto> {
    const [
      dashboardStats,
      monthlySuccessRates,
      topSuccessFactors,
      recentEvaluations,
    ] = await Promise.all([
      this.dashboardService.getDashboardStats(),
      this.dashboardService.getMonthlySuccessRates(),
      this.dashboardService.getTopSuccessFactors(),
      this.dashboardService.getRecentEvaluations(),
    ]);

    return {
      dashboard_stats: dashboardStats,
      monthly_success_rate: monthlySuccessRates,
      top_success_factors: topSuccessFactors,
      recent_evaluations: recentEvaluations,
    };
  }

  async getReportsAnalytics() {
    return this.reportsService.getReportsAnalytics();
  }

  async getSectorAnalytics(sector: string) {
    return this.reportsService.getSectorAnalytics(sector);
  }
}
