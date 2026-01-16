import {
  Controller,
  Get,
  Param,
  Query,
  ParseIntPipe,
  NotFoundException,
} from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { Roles } from "../auth/decorator/roles.decorator";

@Controller({ path: "analytics", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/evaluated-projects
   * Get all evaluated projects (for dropdowns and listings)
   */
  @Get("evaluated-projects")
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
  getDashboardStats() {
    return this.analyticsService.getDashboardStats();
  }
}
