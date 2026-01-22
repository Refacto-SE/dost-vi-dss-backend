import { Module } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { ProjectProposalController } from "@/project-proposal/project-proposal.controller";
import { PrismaModule } from "@/prisma/prisma.module";

// Import repositories
import {
  ProjectRepository,
  ProponentRepository,
  ProjectSectionRepository,
  ProjectFileRepository,
} from "@/project-proposal/repositories";

// Import validators
import { ProjectValidator } from "@/project-proposal/validators";

// Import services
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
  ProjectFileValidationService,
} from "@/project-proposal/services";

@Module({
  imports: [PrismaModule],
  controllers: [ProjectProposalController],
  providers: [
    // Repositories
    ProjectRepository,
    ProponentRepository,
    ProjectSectionRepository,
    ProjectFileRepository,

    // Validators
    ProjectValidator,

    // Services
    ProjectCreationService,
    ProponentManagementService,
    ProjectUpdateService,
    ProjectFileValidationService,

    // Main service
    ProjectProposalService,
  ],
  exports: [ProjectProposalService], // Export so other modules can use it
})
export class ProjectProposalModule {}
