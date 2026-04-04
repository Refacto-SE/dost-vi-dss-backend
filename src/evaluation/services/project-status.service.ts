import { Injectable, Logger } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { PROJECT_STATUS, getRepaymentSuccess } from "@/common/constants";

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
    status: "GRADUATED" | "TERMINATED" | "WITHDRAWN" | "INPROGRESS",
  ): Promise<{ message: string; retraining_triggered?: boolean }> {
    this.logger.log(`Updating project ${projectId} status to ${status}`);

    await this.projectService.updateStatus(projectId, status);

    // If project finished, add to training data
    if (status !== PROJECT_STATUS.INPROGRESS) {
      const repaymentSuccess = getRepaymentSuccess(status);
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
