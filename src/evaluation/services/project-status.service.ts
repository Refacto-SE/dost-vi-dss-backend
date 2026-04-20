import { Injectable, Logger } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { UpdateProjectStatusDto } from "@/project-proposal/dto/update-project-status.dto";
import { ProjectStatus } from "@/generated/prisma/enums";

/**
 * Service for handling project status updates and training data recording.
 */
@Injectable()
export class ProjectStatusService {
  private readonly logger = new Logger(ProjectStatusService.name);

  constructor(private projectService: ProjectProposalService) {}

  /**
   * Update project status through the canonical project service flow.
   */
  async updateStatus(
    projectId: string,
    updateStatusDto: UpdateProjectStatusDto,
  ): Promise<{ message: string }> {
    this.logger.log(
      `Updating project ${projectId} status to ${updateStatusDto.status}`,
    );

    const normalizedUpdateStatusDto: UpdateProjectStatusDto = {
      status: updateStatusDto.status,
      repayment_rate:
        updateStatusDto.status === ProjectStatus.INPROGRESS
          ? null
          : updateStatusDto.repayment_rate,
    };
    await this.projectService.updateStatus(
      projectId,
      normalizedUpdateStatusDto,
    );

    return { message: "Project status updated successfully" };
  }
}
