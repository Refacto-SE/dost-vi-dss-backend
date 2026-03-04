import {
  Controller,
  Get,
  Param,
  BadRequestException,
  Query,
} from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsDocs } from "@/analytics/docs/analytics.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { PaginationParams } from "@/common/dto/pagination.dto";
import { GetSectorAnalyticsQueryDto } from "@/analytics/dto";

@ApiTags("analytics")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "analytics", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/dashboard
   * Get dashboard analytics
   */
  @Get("dashboard1")
  @AnalyticsDocs.getDashboardAnalytics()
  @ResponseMessage("Dashboard analytics retrieved successfully")
  getDashboardAnalytics() {
    return this.analyticsService.getDashboardAnalytics();
  }
  @Get("dashboard")
  getDashboardAnalytics1() {
    return this.analyticsService.getDashboardAnalytics();
  }
  /**
   * GET /analytics/reports
   * Get reports analytics
   */
  @Get("reports")
  @AnalyticsDocs.getReportsAnalytics()
  @ResponseMessage("Reports analytics retrieved successfully")
  getReportsAnalytics() {
    return this.analyticsService.getReportsAnalytics();
  }

  /**
   * GET /analytics/reports/:sector
   * Get analytics for a specific sector
   */
  @Get("reports/:sector")
  @AnalyticsDocs.getSectorAnalytics()
  @ResponseMessage("Sector analytics retrieved successfully")
  getSectorAnalytics(
    @Param("sector") sector: string,
    @Query() query: GetSectorAnalyticsQueryDto,
  ) {
    if (!sector) {
      throw new BadRequestException("Sector parameter is required");
    }

    const { page, limit } = query;

    const pagination: PaginationParams = {
      page,
      limit,
    };

    return this.analyticsService.getSectorAnalytics(pagination, sector);
  }
}
