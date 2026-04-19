import { Module } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { ProjectProposalController } from "@/project-proposal/project-proposal.controller";
import { PrismaModule } from "@/prisma/prisma.module";
import { TrainingDataRepository } from "@/evaluation/repositories";

// Import repositories
import {
  ProjectRepository,
  ProponentRepository,
  ProjectSectionRepository,
} from "@/project-proposal/repositories";

// Import validators
import { ProjectValidator } from "@/project-proposal/validators";

// Import services
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
  ProjectDeletetionService,
} from "@/project-proposal/services";

@Module({
  imports: [PrismaModule],
  controllers: [ProjectProposalController],
  providers: [
    // Repositories
    ProjectRepository,
    ProponentRepository,
    ProjectSectionRepository,
    TrainingDataRepository,

    // Validators
    ProjectValidator,

    // Services
    ProjectCreationService,
    ProjectDeletetionService,
    ProponentManagementService,
    ProjectUpdateService,

    // Main service
    ProjectProposalService,
  ],
  exports: [ProjectProposalService], // Export so other modules can use it
})
export class ProjectProposalModule {}
