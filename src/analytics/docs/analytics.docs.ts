import { applyDecorators } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { DashboardAnalyticsDto } from "@/analytics/dto/dashboard-stats.dto";
import {
  ReportsAnalyticsDto,
  SectorAnalyticsDto,
} from "@/analytics/dto/reports-page-analytics.dto";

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
            total_projects: 20,
            evaluated_projects: 15,
            successful_projects: 10,
            success_rate: 66.7,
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
              project_id: "4r22v7ui-ml09-497e-98d7-4fred4a2e45d8",
              project_title: "AI-Powered Inventory System",
              proponent: "Tech Innovations Inc.",
              evaluated_at: "2026-02-04T07:52:46.902Z",
              success_rate: 78.5,
              evaluation_status: "Successful",
            },
            {
              project_id: "9a8b7c6d-5e4f-3210-9a8b-7c6d5e4f3210",
              project_title: "Smart Agriculture Platform",
              proponent: "GreenFields Corp.",
              evaluated_at: "2026-02-03T10:15:21.331Z",
              success_rate: null,
              evaluation_status: "Pending",
            },
          ],
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/dashboard"),
    );
  }

  /**
   * Documentation for GET /analytics/reports
   * Reports analytics
   */
  static getReportsAnalytics() {
    return applyDecorators(
      ApiOperation({
        summary: "Reports Analytics",
        description:
          "Get total projects, average success rate and sector performance analysis",
      }),
      CommonDocs.standardResponse(
        ReportsAnalyticsDto,
        200,
        "Reports Analytics retrieved successfully",
        "/api/v1/analytics/reports",
        "Reports analytics for all projects",
        {
          total_projects: 120,
          evaluated_projects: 95,
          successful_projects: 72,
          overall_success_rate: 75.8, // (72 / 95) * 100

          sectors: [
            {
              sector: "Agriculture",
              total_projects: 40,
              average_budget: 759999,
              average_success_rate: 68.5,
            },
            {
              sector: "Technology",
              total_projects: 35,
              average_budget: 787138.35,
              average_success_rate: 81.2,
            },
            {
              sector: "Health",
              total_projects: 45,
              average_budget: 912500,
              average_success_rate: 74.3,
            },
          ],
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/reports"),
    );
  }

  /**
   * Documentation for GET /analytics/reports/:sector
   * Sector analytics
   */
  static getSectorAnalytics() {
    return applyDecorators(
      ApiOperation({
        summary: "Sector Analytics",
        description: "Get analytics for every selected sector",
      }),
      CommonDocs.standardResponse(
        SectorAnalyticsDto,
        200,
        "Sector analytics retrieved successfully",
        "/api/v1/analytics/reports/:sector",
        "Sector analytics for every sector",
        {
          sector: "Agriculture",
          projects: [
            {
              id: "4r22v7ui-ml09-497e-98d7-4fred4a2e45d8",
              proponent_id: "7f6468ba-80b7-47cc-bd7b-a1ad92e98ab8",
              project_title: "Agricultural Irrigation System",
              status: "INPROGRESS",
              created_at: new Date("2027-01-15T10:13:16.651Z"),
              updated_at: new Date("2027-01-20T08:00:00.000Z"),
              budget: "732555",
              sector: "Agriculture",
              meta_evaluation: {
                overall_success_rate: 0,
              },
            },
          ],
          total_projects: 1,
          average_budget: 732555,
          average_success_rate: 0,
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/reports/:sector"),
    );
  }
}
