import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { Logger } from "nestjs-pino";
import { AppModule } from "@/app.module";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import cookieParser from "cookie-parser";
import { PrismaClientExceptionFilter } from "@/common/filters/prisma-client-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true, // Buffer logs until pino logger is attached
  });

  // Use Pino logger for all application logging
  const logger = app.get(Logger);
  app.useLogger(logger);

  // Get ConfigService from application context
  const configService = app.get(ConfigService);

  // Cookie parser for refresh tokens
  app.use(cookieParser());

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global exception filters
  // Note: Filters are applied in reverse order - Prisma filter is more specific
  // and should be registered first so it catches Prisma errors before the generic filter
  app.useGlobalFilters(new PrismaClientExceptionFilter());

  // CORS Configuration
  const corsOrigin = configService.get<string>("server.corsOrigin");
  app.enableCors({
    origin: corsOrigin || [
      "http://localhost:3000", // Next.js dev
    ],
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "X-Correlation-ID",
    ],
    exposedHeaders: ["X-Total-Count", "X-Page-Count"],
  });

  // API Prefix & Versioning
  app.setGlobalPrefix("api");
  app.enableVersioning({
    type: VersioningType.URI,
  });

  // Swagger/OpenAPI Documentation
  const apiUrl = configService.get<string>("server.apiUrl");
  const config = new DocumentBuilder()
    .setTitle("DOST VI Decision Support System API")
    .setDescription(
      "REST API for managing project proposals, evaluations, and ML-powered decision support.",
    )
    .setVersion("1.0")
    .addTag("auth", "Authentication and user management")
    .addTag("users", "User operations")
    .addTag("projects", "Project proposal management")
    .addTag("files", "File upload and handling")
    .addTag("evaluation", "ML evaluation workflow")
    .addTag("analytics", "Reporting and analytics")
    .addTag("health", "Health check endpoints")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter JWT access token",
        in: "header",
      },
      "JWT-auth",
    )
    .addServer(apiUrl || "http://localhost:4000", "Development")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: "alpha",
      operationsSorter: "alpha",
    },
    customSiteTitle: "DOST VI DSS API Docs",
  });

  const port = configService.get<number>("server.port") ?? 4000;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  logger.log(`🔍 Health Check: http://localhost:${port}/api/health`);
}

void bootstrap();
