import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { PrismaModule } from "@/prisma/prisma.module";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "@/auth/auth.module";
import { UsersModule } from "@/users/users.module";
import { logger } from "@/middleware/logger.middleware";
import { CorrelationIdMiddleware } from "@/middleware/correlation-id.middleware";
import { ProjectProposalModule } from "@/project-proposal/project-proposal.module";
import { FileHandlingModule } from "@/file-handling/file-handling.module";
import { AnalyticsModule } from "@/analytics/analytics.module";
import { MLClientModule } from "@/ml-client/ml-client.module";
import { EvaluationModule } from "@/evaluation/evaluation.module";
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from "@nestjs/core";
import { JwtAuthGuard } from "@/auth/guards/jwt.guard";
import { RolesGuard } from "@/auth/guards/roles.guard";
import { TempPasswordRestrictionGuard } from "@/auth/guards/temp-password-restriction.guard";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { TransformResponseInterceptor } from "@/common/interceptors/transform-response.interceptor";
import { HttpExceptionFilter } from "@/common/filters/http-exception.filter";
import { ScheduleModule } from "@nestjs/schedule";
import { SystemConfigModule } from "@/system-config/system-config.module";

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
    }),

    ScheduleModule.forRoot(),

    // Rate Limiting Configuration
    ThrottlerModule.forRoot([
      {
        name: "short",
        ttl: 1000, // 1 second
        limit: 10, // 10 requests per second
      },
      {
        name: "medium",
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
      {
        name: "long",
        ttl: 900000, // 15 minutes
        limit: 1000, // 1000 requests per 15 minutes
      },
    ]),
    AuthModule,
    UsersModule,
    ProjectProposalModule,
    FileHandlingModule,
    AnalyticsModule,
    EvaluationModule,
    MLClientModule,
    SystemConfigModule,
  ],
  providers: [
    PrismaService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: TempPasswordRestrictionGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes("*");
    consumer.apply(logger).forRoutes("*");
  }
}
