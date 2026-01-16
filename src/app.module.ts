import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaService } from "./prisma/prisma.service";
import { PrismaModule } from "./prisma/prisma.module";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { logger } from "./middleware/logger.middleware";
import { ProjectProposalModule } from "./project-proposal/project-proposal.module";
import { FileHandlingModule } from "./file-handling/file-handling.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { MLClientModule } from "./ml-client/ml-client.module";
import { EvaluationModule } from "./evaluation/evaluation.module";
import { APP_GUARD } from "@nestjs/core";
import { JwtAuthGuard } from "./auth/guards/jwt.guard";
import { RolesGuard } from "./auth/guards/roles.guard";

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
    }),
    AuthModule,
    UsersModule,
    ProjectProposalModule,
    FileHandlingModule,
    AnalyticsModule,
    EvaluationModule,
    MLClientModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(logger)
      .forRoutes({ path: "cats", method: RequestMethod.GET }); //cats is just an example route
  }
}
