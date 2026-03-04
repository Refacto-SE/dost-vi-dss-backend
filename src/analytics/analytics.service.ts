import { Injectable } from "@nestjs/common";
import { DashboardService } from "@/analytics/services";
import { DashboardDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(private dashboardService: DashboardService) {}

  /**
   * Get dashboard data
   */
  async getDashboard(): Promise<DashboardDto[]> {
    return this.dashboardService.getDashboard();
  }
}
