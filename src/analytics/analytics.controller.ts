import {
  Controller,
  Get,
  Param,
  Query,
  ParseIntPipe,
  NotFoundException,
} from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from "@nestjs/swagger";

@ApiTags("analytics")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "analytics", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/evaluated-projects
   * Get all evaluated projects (for dropdowns and listings)
   */
  @Get("evaluated-projects")
  @ApiOperation({
    summary: "List evaluated projects",
    description:
      "Get all projects that have been evaluated with pagination and sorting",
  })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "sort", required: false, type: String })
  @ApiQuery({ name: "order", required: false, enum: ["asc", "desc"] })
  @ApiResponse({
    status: 200,
    description: "Evaluated projects retrieved successfully",
    schema: {
      example: {
        data: [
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
        pagination: {
          total: 1,
          page: 1,
          limit: 10,
          total_pages: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  async getEvaluatedProjects(
    @Query("page", new ParseIntPipe({ optional: true })) page?: number,
    @Query("limit", new ParseIntPipe({ optional: true })) limit?: number,
    @Query("sort") sort?: string,
    @Query("order") order?: "asc" | "desc",
  ) {
    return this.analyticsService.getEvaluatedProjects({
      page,
      limit,
      sort,
      order,
    });
  }

  /**
   * GET /analytics/recommendations/:projectId
   * Get recommendations for a specific project
   */
  @Get("recommendations/:projectId")
  @ApiOperation({
    summary: "Get project recommendations",
    description: "Get recommendations for a specific project",
  })
  @ApiParam({ name: "projectId", type: String })
  @ApiResponse({
    status: 200,
    description: "Recommendations retrieved successfully",
    schema: {
      example: {
        project_id: "550e8400-e29b-41d4-a716-446655440000",
        project_title: "Community-Based Aquaculture Development",
        proponent: "Barangay Farmers Association",
        evaluation_date: "2026-01-22T13:45:30.000Z",
        predicted_success_rate: 78.5,
        recommendations: [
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
    },
  })
  @ApiResponse({ status: 404, description: "Project not found" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  async getProjectRecommendations(@Param("projectId") projectId: string) {
    try {
      return await this.analyticsService.getProjectRecommendations(projectId);
    } catch (error) {
      if (error instanceof Error) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }

  /**
   * GET /analytics/dashboard
   * Get dashboard statistics
   */
  @Get("dashboard")
  @ApiOperation({
    summary: "Dashboard stats",
    description: "Aggregated metrics for evaluated projects",
  })
  @ApiResponse({
    status: 200,
    description: "Dashboard stats returned",
    schema: {
      example: {
        total_projects: 120,
        evaluated_projects: 95,
        graduated_projects: 30,
        in_progress_projects: 50,
        evaluation_rate: 0.79,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  getDashboardStats() {
    return this.analyticsService.getDashboardStats();
  }
}
