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
        summary: "Dashboard analytics (detailed)",
        description:
          "Returns detailed dashboard analytics including project evaluation results and section factor scores",
      }),
      CommonDocs.standardResponse(
        DashboardAnalyticsDto,
        200,
        "Dashboard analytics retrieved successfully",
        "/api/v1/analytics/dashboard",
        "Detailed dashboard analytics",
        [
          {
            project_id: "4r22v7ui-ml09-497e-98d7-4fred4a2e45d8",
            project_title: "AI-Powered Inventory System",
            proponent_name: "Tech Innovations Inc.",
            sector: "Information Technology",
            success_score: 82.5,
            confidence_score: 90,
            status_label: "APPROVED",
            evaluated_at: "2026-03-04T14:30:00.000Z",
            section_factors: [
              {
                factor_name: "Technical Viability",
                score: 85,
              },
              {
                factor_name: "Market Potential",
                score: 88,
              },
            ],
          },
        ],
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
          average_success_rate: 75.8,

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
                overall_success_rate: 75,
              },
            },
          ],
          total_projects: 1,
          average_budget: 732555,
          average_success_rate: 75,
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/reports/:sector"),
    );
  }
}
