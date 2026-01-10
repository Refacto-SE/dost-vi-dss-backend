import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  EvaluatedProjectsService,
  RecommendationsService,
  DashboardService,
} from "./services";
import { PaginationParams, PaginatedResponseDto } from "./dto/pagination.dto";
import { EvaluatedProjectSummaryDto } from "./dto/evaluated-project-summary.dto";
import { ProjectRecommendationsDto } from "./dto/project-recommendations.dto";
import { DashboardStatsDto } from "./dto/dashboard-stats.dto";

/**
 * Orchestrator for analytics operations.
 * Coordinates data retrieval and delegates to specialized services.
 */
@Injectable()
export class AnalyticsService {
  constructor(
    private prisma: PrismaService,
    private evaluatedProjectsService: EvaluatedProjectsService,
    private recommendationsService: RecommendationsService,
    private dashboardService: DashboardService,
  ) {}

  /**
   * Get all evaluated projects with pagination and filters
   */
  async getEvaluatedProjects(
    params: PaginationParams = {},
  ): Promise<PaginatedResponseDto<EvaluatedProjectSummaryDto>> {
    return this.evaluatedProjectsService.getEvaluatedProjects(params);
  }

  /**
   * Get recommendations for a specific project
   */
  async getProjectRecommendations(
    projectId: string,
  ): Promise<ProjectRecommendationsDto> {
    return this.recommendationsService.getProjectRecommendations(projectId);
  }

  /**
   * Get dashboard statistics
   */
  async getDashboardStats(): Promise<DashboardStatsDto> {
    return this.dashboardService.getDashboardStats();
  }
}
