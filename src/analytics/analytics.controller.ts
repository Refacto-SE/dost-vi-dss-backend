import { Controller, Get } from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsDocs } from "@/analytics/docs/analytics.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { EVALUATOR_AND_ADMIN } from "@/common/constants";

@ApiTags("analytics")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "analytics", version: "1" })
@Roles(...EVALUATOR_AND_ADMIN)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/dashboard
   * Get dashboard data
   */
  @AnalyticsDocs.getDashboard()
  @ResponseMessage("Dashboard resource retrieved successfully")
  @Get("dashboard")
  getDashboard() {
    return this.analyticsService.getDashboard();
  }
}
