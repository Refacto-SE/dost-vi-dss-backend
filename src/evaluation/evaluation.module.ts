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

// Import project-proposal repositories (used by services)
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { ProponentRepository } from "@/project-proposal/repositories/proponent.repository";

// Import evaluation repositories (only the ones actually used)
import {
  MetaEvaluationRepository,
  ProjectSectionRepository,
  EvaluationAggregateRepository,
  TrainingDataRepository,
  RecommendationRepository,
} from "@/evaluation/repositories";

// Import validators
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";

// Import services
import {
  EvaluationStorageService,
  EvaluatedProjectQueryService,
  FeedbackService,
  ProjectStatusService,
  TrainingDataService,
  RecommendationService,
  StatusLabelClassifierService,
  RetrainingService,
} from "@/evaluation/services";
import { SystemConfigModule } from "@/system-config/system-config.module";

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    ProjectProposalModule,
    FileHandlingModule,
    MLClientModule,
    SystemConfigModule,
  ],
  controllers: [EvaluationController, HealthController],
  providers: [
    // Project-Proposal Repositories
    ProjectRepository,
    ProponentRepository,

    // Evaluation Repositories
    MetaEvaluationRepository, // Used by query service
    ProjectSectionRepository, // Used by query service
    EvaluationAggregateRepository, // Used by storage service
    TrainingDataRepository, // Used by training data service
    RecommendationRepository,

    // Validators
    EvaluationPrerequisitesValidator,

    // Services
    EvaluationStorageService,
    EvaluatedProjectQueryService,
    FeedbackService,
    ProjectStatusService,
    TrainingDataService,
    RecommendationService,
    StatusLabelClassifierService,
    RetrainingService,

    // Main service
    EvaluationService,
  ],
  exports: [EvaluationService, TrainingDataService],
})
export class EvaluationModule {}
