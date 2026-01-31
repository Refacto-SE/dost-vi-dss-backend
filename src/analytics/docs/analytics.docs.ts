import { applyDecorators } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { DashboardStatsDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Swagger documentation for Analytics endpoints
 */
export class AnalyticsDocs {
  /**
   * Documentation for GET /analytics/dashboard
   * Dashboard stats
   */
  static getDashboard() {
    return applyDecorators(
      ApiOperation({
        summary: "Dashboard stats",
        description: "Aggregated metrics for evaluated projects",
      }),
      CommonDocs.standardResponse(
        DashboardStatsDto,
        200,
        "Dashboard statistics retrieved successfully",
        "/api/v1/analytics/dashboard",
        "Aggregated metrics for evaluated projects",
        {
          total_projects: 120,
          evaluated_projects: 95,
          graduated_projects: 30,
          in_progress_projects: 50,
          evaluation_rate: 0.79,
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/dashboard"),
    );
  }
}
