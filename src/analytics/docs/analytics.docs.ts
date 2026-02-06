import { applyDecorators } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { DashboardAnalyticsDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Swagger documentation for Analytics endpoints
 */
export class AnalyticsDocs {
  /**
   * Documentation for GET /analytics/dashboard
   * Combined dashboard analytics
   */
  static getDashboardAnalytics() {
    return applyDecorators(
      ApiOperation({
        summary: "Dashboard analytics",
        description:
          "Combined dashboard analytics including statistics, monthly updates, success rates, top success factors, and recent evaluations",
      }),
      CommonDocs.standardResponse(
        DashboardAnalyticsDto,
        200,
        "Dashboard analytics retrieved successfully",
        "/api/v1/analytics/dashboard",
        "Combined dashboard analytics",
        {
          dashboard_stats: {
            total_projects: 120,
            evaluated_projects: 95,
            graduated_projects: 30,
            in_progress_projects: 50,
            evaluation_rate: 79,
          },
          monthly_updates: {
            success_rate_change: 3.2,
            projects_added: 5,
          },
          monthly_success_rate: [
            {
              month: "2026-02",
              average_success_rate: 78.5,
            },
          ],
          top_success_factors: [
            {
              factor: "Technical Viability",
              impact_score: 82.4,
            },
            {
              factor: "Market Potential",
              impact_score: 88.1,
            },
          ],
          recent_evaluations: [
            {
              project_title: "AI-Powered Inventory System",
              proponent: "Tech Innovations Inc.",
              created_at: "2026-02-04T07:52:46.902Z",
              success_rate: 78.5,
              evaluation_status: "Successful",
            },
            {
              project_title: "Smart Agriculture Platform",
              proponent: "GreenFields Corp.",
              created_at: "2026-02-03T10:15:21.331Z",
              success_rate: null,
              evaluation_status: "Not Evaluated",
            },
          ],
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/dashboard"),
    );
  }
}
