import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { PrismaModule } from "@/prisma/prisma.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { AuthModule } from "@/auth/auth.module";
import { UsersModule } from "@/users/users.module";
import { CorrelationIdMiddleware } from "@/middleware/correlation-id.middleware";
import { ProjectProposalModule } from "@/project-proposal/project-proposal.module";
import { FileHandlingModule } from "@/file-handling/file-handling.module";
import { AnalyticsModule } from "@/analytics/analytics.module";
import { MLClientModule } from "@/ml-client/ml-client.module";
import { EvaluationModule } from "@/evaluation/evaluation.module";
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from "@nestjs/core";
import { JwtAuthGuard } from "@/auth/guards/jwt.guard";
import { RolesGuard } from "@/auth/guards/roles.guard";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { TransformResponseInterceptor } from "@/common/interceptors/transform-response.interceptor";
import { HttpExceptionFilter } from "@/common/filters/http-exception.filter";
import { ScheduleModule } from "@nestjs/schedule";
import { configuration, envValidationSchema } from "@/config";
import { randomUUID } from "crypto";
import { IncomingMessage } from "http";

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: {
        abortEarly: false, // Report all validation errors, not just the first
        allowUnknown: true, // Allow unknown keys in env
      },
    }),

    // Structured Logging with Pino
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isProduction = configService.get<boolean>("isProduction");

        return {
          pinoHttp: {
            // Generate request ID for correlation
            genReqId: (req: IncomingMessage) => {
              const existingId = req.headers["x-correlation-id"];
              return (
                (Array.isArray(existingId) ? existingId[0] : existingId) ||
                randomUUID()
              );
            },
            // Customize logged request properties
            customProps: (req: IncomingMessage) => ({
              correlationId:
                req.headers["x-correlation-id"] ||
                (req as IncomingMessage & { id?: string }).id,
            }),
            // Redact sensitive headers
            redact: ["req.headers.authorization", "req.headers.cookie"],
            // Log level based on status code
            customLogLevel: (
              _req: IncomingMessage,
              res: { statusCode: number },
            ) => {
              if (res.statusCode >= 500) return "error";
              if (res.statusCode >= 400) return "warn";
              return "info";
            },
            // Transport configuration
            transport: isProduction
              ? undefined // JSON output in production (default)
              : {
                  target: "pino-pretty",
                  options: {
                    colorize: true,
                    singleLine: false,
                    translateTime: "SYS:standard",
                    ignore: "pid,hostname",
                  },
                },
            // Base logging level
            level: isProduction ? "info" : "debug",
          },
        };
      },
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
  ],
  providers: [
    PrismaService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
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
    // CorrelationIdMiddleware still sets response header for client tracing
    consumer.apply(CorrelationIdMiddleware).forRoutes("*");
    // Note: Removed old logger middleware - pino-http handles HTTP logging
  }
}
