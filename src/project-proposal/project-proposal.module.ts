import { Module } from "@nestjs/common";
import { ProjectProposalService } from "./project-proposal.service";
import { ProjectProposalController } from "./project-proposal.controller";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [ProjectProposalController],
  providers: [ProjectProposalService],
  exports: [ProjectProposalService], // Export so other modules can use it
})
export class ProjectProposalModule {}
