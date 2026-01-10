import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EvaluationService } from "./evaluation.service";
import {
  EvaluationController,
  HealthController,
} from "./evaluation.controller";
import { PrismaModule } from "../prisma/prisma.module";
import { ProjectProposalModule } from "../project-proposal/project-proposal.module";
import { FileHandlingModule } from "../file-handling/file-handling.module";

// Import repositories
import {
  EvaluationRepository,
  ExplanationRepository,
  RecommendationRepository,
  ModelVersionRepository,
  TrainingDataRepository,
} from "./repositories";

// Import validators
import { EvaluationPrerequisitesValidator } from "./validators";

// Import services
import {
  EvaluationStorageService,
  TrainingDataService,
  EvaluatedProjectQueryService,
  FeedbackService,
  ProjectStatusService,
} from "./services";

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    ProjectProposalModule,
    FileHandlingModule,
  ],
  controllers: [EvaluationController, HealthController],
  providers: [
    // Repositories
    EvaluationRepository,
    ExplanationRepository,
    RecommendationRepository,
    ModelVersionRepository,
    TrainingDataRepository,

    // Validators
    EvaluationPrerequisitesValidator,

    // Services
    EvaluationStorageService,
    TrainingDataService,
    EvaluatedProjectQueryService,
    FeedbackService,
    ProjectStatusService,

    // Main service
    EvaluationService,
  ],
  exports: [EvaluationService],
})
export class EvaluationModule {}
