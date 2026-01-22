import { Module } from "@nestjs/common";
import { AnalyticsService } from "@/analytics/analytics.service";
import { AnalyticsController } from "@/analytics/analytics.controller";
import { PrismaModule } from "@/prisma/prisma.module";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  EvaluatedProjectsService,
  RecommendationsService,
  DashboardService,
} from "@/analytics/services";

@Module({
  imports: [PrismaModule],
  controllers: [AnalyticsController],
  providers: [
    AnalyticsService,
    AnalyticsRepository,
    EvaluatedProjectsService,
    RecommendationsService,
    DashboardService,
  ],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
