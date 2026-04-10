import { Injectable, Logger } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { UpdateProjectStatusDto } from "@/project-proposal/dto/update-project-status.dto";
import { ProjectStatus } from "@/generated/prisma/enums";

/**
 * Service for handling project status updates and training data recording.
 */
@Injectable()
export class ProjectStatusService {
  private readonly logger = new Logger(ProjectStatusService.name);

  constructor(
    private projectService: ProjectProposalService,
    private trainingData: TrainingDataService,
  ) {}

  /**
   * Update project status and trigger retraining if threshold met
   */
  async updateStatus(
    projectId: string,
    updateStatusDto: UpdateProjectStatusDto,
  ): Promise<{ message: string; retraining_triggered?: boolean }> {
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

    // If project finished, add to training data
    if (updateStatusDto.status !== ProjectStatus.INPROGRESS) {
      const repaymentSuccess =
        updateStatusDto.status === ProjectStatus.GRADUATED ? 1 : 0;
      const result = await this.trainingData.recordProjectOutcome(
        projectId,
        repaymentSuccess,
      );

      if (result.retrainingTriggered) {
        return {
          message: "Project status updated and retraining triggered",
          retraining_triggered: true,
        };
      }
    }

    return { message: "Project status updated successfully" };
  }
}
