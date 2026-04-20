import { Controller, Get } from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AnalyticsDocs } from "@/analytics/docs/analytics.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("analytics")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "analytics", version: "1" })
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /analytics/dashboard
   * Get dashboard data
   */
  @Roles("EVALUATOR", "ADMIN")
  @AnalyticsDocs.getDashboard()
  @ResponseMessage("Dashboard resource retrieved successfully")
  @Get("dashboard")
  getDashboard() {
    return this.analyticsService.getDashboard();
  }

  /**
   * GET /analytics/admin-dashboard
   * Get admin dashboard statistics
   */
  @Roles("ADMIN")
  @AnalyticsDocs.getAdminDashboard()
  @ResponseMessage("Admin dashboard data retrieved successfully")
  @Get("admin-dashboard")
  getAdminDashboard() {
    return this.analyticsService.getAdminDashboard();
  }
}
