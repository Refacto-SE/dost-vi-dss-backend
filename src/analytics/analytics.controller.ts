import { Controller, Get } from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsDocs } from "@/analytics/docs/analytics.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("analytics")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "analytics", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/dashboard
   * Get dashboard statistics
   */
  @Get("dashboard")
  @AnalyticsDocs.getDashboard()
  @ResponseMessage("Dashboard statistics retrieved successfully")
  getDashboardStats() {
    return this.analyticsService.getDashboardStats();
  }

  @Get("monthly")
  getMonthlySuccessRates() {
    return this.analyticsService.getMonthlySuccessRates();
  }

  @Get("recent")
  getRecentEvaluations() {
    return this.analyticsService.getRecentEvaluations();
  }

  @Get("updates")
  getMonthlyUpdates() {
    return this.analyticsService.getMonthlyUpdates();
  }

  @Get("factors")
  getTopSuccessFactors() {
    return this.analyticsService.getTopSuccessFactors();
  }
}
