import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EvaluationService } from "@/evaluation/evaluation.service";
import {
  EvaluationController,
  HealthController,
} from "@/evaluation/evaluation.controller";
import { PrismaModule } from "@/prisma/prisma.module";
import { ProjectProposalModule } from "@/project-proposal/project-proposal.module";
import { FileHandlingModule } from "@/file-handling/file-handling.module";
import { MLClientModule } from "@/ml-client/ml-client.module";

// Import repositories
import {
  EvaluationRepository,
  ExplanationRepository,
  RecommendationRepository,
  ModelVersionRepository,
  TrainingDataRepository,
} from "@/evaluation/repositories";

// Import validators
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";

// Import services
import {
  EvaluationStorageService,
  TrainingDataService,
  EvaluatedProjectQueryService,
  FeedbackService,
  ProjectStatusService,
} from "@/evaluation/services";

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    ProjectProposalModule,
    FileHandlingModule,
    MLClientModule,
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
