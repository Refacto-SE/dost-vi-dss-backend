import { Module } from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { AnalyticsController } from "./analytics.controller";
import { PrismaModule } from "../prisma/prisma.module";
import { AnalyticsRepository } from "./repositories";
import {
  EvaluatedProjectsService,
  RecommendationsService,
  DashboardService,
} from "./services";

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
