import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import { AnalyticsMapper } from "@/analytics/mappers";
import { EvaluatedProjectSummaryDto } from "@/analytics/dto/evaluated-project-summary.dto";
import {
  PaginatedResponseDto,
  PaginationParams,
  PaginationMeta,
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

    const [projects, totalCount] = await Promise.all([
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

    const pageCount = Math.ceil(totalCount / limit);
    const itemCount = data.length;

    const meta: PaginationMeta = {
      page,
      limit,
      itemCount,
      pageCount,
      totalCount,
      hasPreviousPage: page > 1,
      hasNextPage: page < pageCount,
    };

    const response: PaginatedResponseDto<EvaluatedProjectSummaryDto> = {
      data,
      meta,
    };

    return response;
  }
}
