import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType, Logger } from "@nestjs/common";
import { AppModule } from "@/app.module";
import { InitialAdminBootstrapService } from "@/users/services";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";

async function bootstrap() {
  const logger = new Logger("Bootstrap");
  const app = await NestFactory.create(AppModule);

  const initialAdminBootstrapService = app.get(InitialAdminBootstrapService);
  try {
    await initialAdminBootstrapService.ensureInitialAdmin();
  } catch (error) {
    logger.error(
      "Initial admin bootstrap failed",
      error instanceof Error ? error.stack : undefined,
    );
    throw error;
  }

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

  // CORS Configuration
  app.enableCors({
    origin: process.env.CORS_ORIGIN || [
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
    .addServer(process.env.API_URL || "http://localhost:4000", "Development")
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

  const port = process.env.PORT ?? 4000;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
  logger.log(`🔍 Health Check: http://localhost:${port}/api/health`);
}

void bootstrap();
