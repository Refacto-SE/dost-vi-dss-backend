import { Injectable } from "@nestjs/common";
import { DashboardService } from "@/analytics/services";
import { DashboardStatsDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(private dashboardService: DashboardService) {}

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(): Promise<DashboardStatsDto> {
    return this.dashboardService.getDashboardStats();
  }

  async getMonthlySuccessRates() {
    return await this.dashboardService.getMonthlySuccessRates();
  }

  async getRecentEvaluations() {
    return await this.dashboardService.getRecentEvaluations();
  }

  async getMonthlyUpdates() {
    return await this.dashboardService.getMonthlyUpdates();
  }

  async getTopSuccessFactors() {
    return await this.dashboardService.getTopSuccessFactors();
  }
}
