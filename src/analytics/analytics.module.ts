import { Module } from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { AnalyticsController } from "@/analytics/analytics.controller";
import { PrismaModule } from "@/prisma/prisma.module";
import { AnalyticsRepository } from "@/analytics/repositories";
import { DashboardService, AdminDashboardService } from "@/analytics/services";
import { MLClientModule } from "@/ml-client/ml-client.module";

@Module({
  imports: [PrismaModule, MLClientModule],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsService,
    AnalyticsRepository,
    DashboardService,
    AdminDashboardService,
  ],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
