import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from "@nestjs/common";
import { TrainingDataRepository } from "@/evaluation/repositories";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { EvaluationRecordDto } from "@/ml-client/dto";
import {
  Prisma,
  Training_Data,
  ProjectStatus,
} from "@/generated/prisma/client";

@Injectable()
export class TrainingDataService {
  private readonly logger = new Logger(TrainingDataService.name);

  constructor(
    private readonly trainingDataRepo: TrainingDataRepository,
    private readonly projectRepo: ProjectRepository,
  ) {}

  async createFromEvaluation(
    data: {
      projectId: string;
      record: EvaluationRecordDto;
      projectStatusSnapshot: ProjectStatus;
      repaymentRateSnapshot?: number | null;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Training_Data> {
    return this.trainingDataRepo.create(
      {
        project_id: data.projectId,
        ...data.record,
        project_status_snapshot: data.projectStatusSnapshot,
        repayment_rate_snapshot: data.repaymentRateSnapshot ?? null,
      },
      tx,
    );
  }

  async getByProjectId(projectId: string): Promise<Training_Data | null> {
    return this.trainingDataRepo.findByProjectId(projectId);
  }

  async syncProjectOutcomeSnapshot(projectId: string): Promise<Training_Data> {
    const project = await this.projectRepo.findById(projectId);

    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    const existing = await this.trainingDataRepo.findByProjectId(projectId);
    if (!existing) {
      this.logger.error(
        `Cannot sync training outcome because training data is missing for project ${projectId}`,
      );
      throw new InternalServerErrorException(
        `Training data for project ${projectId} is missing`,
      );
    }

    return this.trainingDataRepo.updateOutcomeSnapshot(projectId, {
      project_status_snapshot: project.status,
      repayment_rate_snapshot: project.repayment_rate ?? null,
    });
  }

  async getTrainingDataCount(): Promise<number> {
    return this.trainingDataRepo.count();
  }

  async getEligibleTrainingDataCount(): Promise<number> {
    return this.trainingDataRepo.countEligibleUnincluded();
  }

  async getEligibleTrainingData(limit: number): Promise<Training_Data[]> {
    return this.trainingDataRepo.findEligibleForRetraining(limit);
  }

  async claimEligibleTrainingData(
    limit: number,
    claimToken: string,
  ): Promise<Training_Data[]> {
    return this.trainingDataRepo.claimEligibleForRetraining(limit, claimToken);
  }

  async markRecordsIncluded(projectIds: string[]): Promise<void> {
    await this.trainingDataRepo.markAsIncluded(projectIds);
  }

  async markRetrainAttemptFailed(
    projectIds: string[],
    errorMessage: string,
  ): Promise<void> {
    await this.trainingDataRepo.markRetrainAttemptFailed(
      projectIds,
      errorMessage,
    );
  }
}
