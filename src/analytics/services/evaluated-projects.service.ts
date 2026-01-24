import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import { AnalyticsMapper } from "@/analytics/mappers";
import { EvaluatedProjectSummaryDto } from "@/analytics/dto/evaluated-project-summary.dto";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/analytics/dto/pagination.dto";

/**
 * Service for evaluated projects listing.
 * Handles pagination and data transformation.
 */
@Injectable()
export class EvaluatedProjectsService {
  constructor(private repo: AnalyticsRepository) {}

  /**
   * Get all evaluated projects with pagination
   */
  async getEvaluatedProjects(
    params: PaginationParams = {},
  ): Promise<PaginatedResponseDto<EvaluatedProjectSummaryDto>> {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;
    const sortField = params.sort || "created_at";
    const sortOrder = params.order || "desc";

    const [projects, total] = await Promise.all([
      this.repo.findEvaluatedProjects({
        skip,
        take: limit,
        sortField,
        sortOrder,
      }),
      this.repo.countEvaluatedProjects(),
    ]);

    const data = projects.map((project) =>
      AnalyticsMapper.toEvaluatedProjectSummary(project),
    );

    const response: PaginatedResponseDto<EvaluatedProjectSummaryDto> = {
      data,
      pagination: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    };

    return response;
  }
}
