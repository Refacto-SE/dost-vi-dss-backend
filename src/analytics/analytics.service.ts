import { Injectable } from "@nestjs/common";
import { DashboardService } from "@/analytics/services";
import {
  DashboardAnalyticsDto,
  DashboardAnalyticsDto1,
} from "@/analytics/dto/dashboard-stats.dto";
import { ReportsService } from "@/analytics/services";
import { ReportsAnalyticsDto, SectorAnalyticsDto } from "@/analytics/dto";
import { PaginationParams } from "@/common/dto/pagination.dto";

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
  async getDashboardAnalytics1(): Promise<DashboardAnalyticsDto1> {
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

  async getReportsAnalytics(): Promise<ReportsAnalyticsDto> {
    return this.reportsService.getReportsAnalytics();
  }

  async getSectorAnalytics(
    pagination: PaginationParams,
    sector: string,
  ): Promise<SectorAnalyticsDto> {
    return this.reportsService.getSectorAnalytics(pagination, sector);
  }

  async getDashboardAnalytics(): Promise<DashboardAnalyticsDto[]> {
    return this.dashboardService.getDashboardAnalytics();
  }
}
