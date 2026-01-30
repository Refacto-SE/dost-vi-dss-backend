import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiQuery } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { EvaluatedProjectSummaryDto } from "@/analytics/dto/evaluated-project-summary.dto";
import { ProjectRecommendationsDto } from "@/analytics/dto/project-recommendations.dto";
import { DashboardStatsDto } from "@/analytics/dto/dashboard-stats.dto";

/**
 * Swagger documentation for Analytics endpoints
 */
export class AnalyticsDocs {
  /**
   * Documentation for GET /analytics/evaluated-projects
   * List evaluated projects
   */
  static getEvaluatedProjects() {
    return applyDecorators(
      ApiOperation({
        summary: "List evaluated projects",
        description:
          "Get all projects that have been evaluated with pagination and sorting",
      }),
      CommonDocs.pagination(),
      ApiQuery({
        name: "sort",
        required: false,
        type: String,
        description:
          "Field to sort by (e.g., 'project_title', 'evaluation_date', 'predicted_success_rate')",
        example: "predicted_success_rate",
      }),
      ApiQuery({
        name: "order",
        required: false,
        enum: ["asc", "desc"],
        description: "Sort order: ascending or descending",
        example: "desc",
      }),
      CommonDocs.paginatedResponse(
        EvaluatedProjectSummaryDto,
        "Evaluated projects list retrieved successfully",
        "/api/v1/analytics/evaluated-projects",
        "List of evaluated projects with pagination",
        [
          {
            project_id: "550e8400-e29b-41d4-a716-446655440000",
            project_title: "Community-Based Aquaculture Development",
            proponent: "Barangay Farmers Association",
            evaluation_date: "2026-01-22T13:45:30.000Z",
            budget: 850000,
            duration_months: 24,
            predicted_success_rate: 78.5,
            sector: "Agriculture",
            status: "INPROGRESS",
            prediction_summary: "Strong fundamentals with manageable risks",
            last_updated: "2026-01-22T14:00:00.000Z",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/analytics/evaluated-projects"),
    );
  }

  /**
   * Documentation for GET /analytics/recommendations/:projectId
   * Get project recommendations
   */
  static getRecommendations() {
    return applyDecorators(
      ApiOperation({
        summary: "Get project recommendations",
        description:
          "Get recommendations for a specific project grouped by severity",
      }),
      ApiParam({ name: "projectId", type: String }),
      CommonDocs.standardResponse(
        ProjectRecommendationsDto,
        200,
        "Project recommendations retrieved successfully",
        "/api/v1/analytics/recommendations/:projectId",
        "Detailed recommendations for the project grouped into Critical, Moderate, and Minor",
        {
          project_id: "550e8400-e29b-41d4-a716-446655440000",
          project_title: "Community-Based Aquaculture Development",
          proponent: "Barangay Farmers Association",
          evaluation_date: "2026-01-22T13:45:30.000Z",
          predicted_success_rate: 78.5,
          recommendations: {
            CRITICAL: {
              count: 1,
              items: [
                {
                  section_name: "Technical Feasibility",
                  summary: {
                    title: "Upgrade water quality monitoring",
                    body: "Install automated sensors to prevent stock loss",
                  },
                  action_items: [
                    "Install dissolved oxygen sensors",
                    "Train staff on data monitoring",
                  ],
                  severity: "CRITICAL",
                },
              ],
            },
            MODERATE: {
              count: 1,
              items: [
                {
                  section_name: "Financial Viability",
                  summary: {
                    title: "Strengthen cash flow monitoring",
                    body: "Quarterly monitoring to mitigate revenue volatility",
                  },
                  action_items: [
                    "Monitor monthly cash flow",
                    "Prepare quarterly financial statements",
                  ],
                  severity: "MODERATE",
                },
              ],
            },
            MINOR: {
              count: 0,
              items: [],
            },
          },
        },
      ),
      CommonDocs.notFoundResponse(
        "Project",
        "/api/v1/analytics/recommendations/:projectId",
      ),
      CommonDocs.unauthorizedResponse(
        "/api/v1/analytics/recommendations/:projectId",
      ),
    );
  }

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
