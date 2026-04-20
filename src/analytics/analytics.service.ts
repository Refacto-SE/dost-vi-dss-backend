import { Injectable } from "@nestjs/common";
import { DashboardService, AdminDashboardService } from "@/analytics/services";
import { DashboardDto } from "@/analytics/dto/dashboard-stats.dto";
import { AdminDashboardDto } from "@/analytics/dto/admin-dashboard.dto";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private dashboardService: DashboardService,
    private adminDashboardService: AdminDashboardService,
  ) {}

  /**
   * Get dashboard data
   */
  async getDashboard(): Promise<DashboardDto[]> {
    return this.dashboardService.getDashboard();
  }

  /**
   * Get admin dashboard statistics
   */
  async getAdminDashboard(): Promise<AdminDashboardDto> {
    return this.adminDashboardService.getAdminDashboard();
  }
}
