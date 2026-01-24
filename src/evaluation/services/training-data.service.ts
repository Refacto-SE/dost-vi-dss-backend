import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { TrainingDataRepository } from "@/evaluation/repositories";

/**
 * Handles training data operations for model improvement.
 * Manages feedback accumulation and retraining triggers.
 */
@Injectable()
export class TrainingDataService {
  private readonly logger = new Logger(TrainingDataService.name);
  private readonly RETRAINING_THRESHOLD = 50; // Configurable

  constructor(
    private trainingDataRepo: TrainingDataRepository,
    private prisma: PrismaService,
  ) {}

  /**
   * Records training data when a project completes its lifecycle.
   * Returns true if retraining threshold is reached.
   */
  async recordProjectOutcome(
    projectId: string,
    repaymentSuccess: number, // 1 for GRADUATED, 0 otherwise
  ): Promise<{ retrainingTriggered: boolean; trainingCount: number }> {
    // Use transaction to create all training data atomically
    await this.prisma.$transaction(async (tx) => {
      const projectSections = await tx.project_Section.findMany({
        where: { project_id: projectId },
      });

      // Create training data for each section
      for (const section of projectSections) {
        await tx.training_Data.create({
          data: {
            project_section_id: section.id,
            processed_text: `Training data for completed project ${projectId}`,
            repayment_success: repaymentSuccess,
          },
        });
      }
    });

    // Check if retraining threshold is met
    const totalTrainingData = await this.trainingDataRepo.count();
    const retrainingTriggered = totalTrainingData >= this.RETRAINING_THRESHOLD;

    if (retrainingTriggered) {
      this.logger.log(
        `Retraining threshold (${this.RETRAINING_THRESHOLD}) reached. Total training data: ${totalTrainingData}`,
      );
      // TODO: Trigger actual ML service retraining endpoint
    }

    return {
      retrainingTriggered,
      trainingCount: totalTrainingData,
    };
  }

  /**
   * Gets current training data count.
   */
  async getTrainingDataCount(): Promise<number> {
    return this.trainingDataRepo.count();
  }
}
