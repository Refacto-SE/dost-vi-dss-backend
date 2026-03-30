import { applyDecorators } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { DashboardDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Swagger documentation for Analytics endpoints
 */
export class AnalyticsDocs {
  /**
   * Documentation for GET /analytics/dashboard
   */
  static getDashboard() {
    return applyDecorators(
      ApiOperation({
        summary: "Dashboard analytics (detailed)",
        description:
          "Returns detailed dashboard analytics including project evaluation results and section factor scores",
      }),
      CommonDocs.standardResponse(
        DashboardDto,
        200,
        "Dashboard resource retrieved successfully",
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
                classification: "High",
              },
              {
                factor_name: "Market Potential",
                classification: "Medium",
              },
            ],
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/dashboard"),
    );
  }
}
