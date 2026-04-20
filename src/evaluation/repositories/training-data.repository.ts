import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import {
  Prisma,
  Training_Data,
  ProjectStatus,
} from "@/generated/prisma/client";

const RETRAIN_IN_PROGRESS_PREFIX = "RETRAIN_IN_PROGRESS:";
export const DATA_QUALITY_ERROR_PREFIX = "DATA_QUALITY_ERROR:";
const RETRAIN_CLAIM_STALE_MINUTES = 30;

export interface CreateTrainingDataInput {
  project_id: string;
  profit_status: string;
  organization_type: string;
  enterprise_type: string;
  years_operated: number;
  total_workers: number;
  ifund: number;
  total_project_cost: number;
  proponent_equity: number;
  marketing_aspect: string;
  technological_aspect: string;
  financial_aspect: string;
  management_aspect: string;
  socio_economic_aspect: string;
  environmental_aspect: string;
  project_status_snapshot?: ProjectStatus | null;
  repayment_rate_snapshot?: number | null;
}

export interface UpdateTrainingOutcomeInput {
  project_status_snapshot: ProjectStatus | null;
  repayment_rate_snapshot: number | null;
}

@Injectable()
export class TrainingDataRepository {
  constructor(private prisma: PrismaService) {}

  private buildRetrainEligibilityWhere(
    staleClaimBefore: Date,
  ): Prisma.Training_DataWhereInput {
    return {
      included_in_training: false,
      AND: [
        {
          OR: [
            {
              repayment_rate_snapshot: { not: null },
            },
            {
              project: {
                project_sections: {
                  some: {
                    evaluations: {
                      some: {
                        feedbacks: {
                          some: {
                            marketing_label: { not: null },
                            technological_label: { not: null },
                            financial_label: { not: null },
                            management_label: { not: null },
                            socio_economic_label: { not: null },
                            environmental_label: { not: null },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        {
          OR: [
            { last_retrain_error: null },
            {
              // Has a transient error but is not in-progress and not permanently quarantined.
              AND: [
                {
                  NOT: {
                    last_retrain_error: {
                      startsWith: RETRAIN_IN_PROGRESS_PREFIX,
                    },
                  },
                },
                {
                  NOT: {
                    last_retrain_error: {
                      startsWith: DATA_QUALITY_ERROR_PREFIX,
                    },
                  },
                },
              ],
            },
            {
              // Stale in-progress claim — safe to reclaim.
              AND: [
                {
                  last_retrain_error: {
                    startsWith: RETRAIN_IN_PROGRESS_PREFIX,
                  },
                },
                {
                  last_retrain_attempt_at: {
                    lt: staleClaimBefore,
                  },
                },
              ],
            },
          ],
        },
      ],
    };
  }

  private getStaleClaimThreshold(): Date {
    return new Date(Date.now() - RETRAIN_CLAIM_STALE_MINUTES * 60 * 1000);
  }

  async create(
    data: CreateTrainingDataInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Training_Data> {
    const client = tx || this.prisma;
    return client.training_Data.create({ data });
  }

  async findByProjectId(projectId: string): Promise<Training_Data | null> {
    return this.prisma.training_Data.findUnique({
      where: { project_id: projectId },
    });
  }

  async updateOutcomeSnapshot(
    projectId: string,
    data: UpdateTrainingOutcomeInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Training_Data> {
    const client = tx || this.prisma;
    return client.training_Data.update({
      where: { project_id: projectId },
      data,
    });
  }

  async count(): Promise<number> {
    return this.prisma.training_Data.count();
  }

  async countEligibleUnincluded(): Promise<number> {
    const staleClaimBefore = this.getStaleClaimThreshold();

    return this.prisma.training_Data.count({
      where: this.buildRetrainEligibilityWhere(staleClaimBefore),
    });
  }

  async findEligibleForRetraining(limit: number): Promise<Training_Data[]> {
    const staleClaimBefore = this.getStaleClaimThreshold();

    return this.prisma.training_Data.findMany({
      where: this.buildRetrainEligibilityWhere(staleClaimBefore),
      orderBy: {
        created_at: "asc",
      },
      take: limit,
    });
  }

  async claimEligibleForRetraining(
    limit: number,
    claimToken: string,
  ): Promise<Training_Data[]> {
    if (limit <= 0) {
      return [];
    }

    const candidates = await this.findEligibleForRetraining(limit);
    if (candidates.length === 0) {
      return [];
    }

    const candidateIds = candidates.map((record) => record.project_id);
    const claimMarker = `${RETRAIN_IN_PROGRESS_PREFIX}${claimToken}`;
    const staleClaimBefore = this.getStaleClaimThreshold();

    await this.prisma.training_Data.updateMany({
      where: {
        project_id: { in: candidateIds },
        ...this.buildRetrainEligibilityWhere(staleClaimBefore),
      },
      data: {
        last_retrain_attempt_at: new Date(),
        last_retrain_error: claimMarker,
      },
    });

    return this.prisma.training_Data.findMany({
      where: {
        project_id: { in: candidateIds },
        last_retrain_error: claimMarker,
      },
      orderBy: {
        created_at: "asc",
      },
    });
  }

  async markAsIncluded(projectIds: string[]): Promise<void> {
    if (projectIds.length === 0) {
      return;
    }

    await this.prisma.training_Data.updateMany({
      where: {
        project_id: { in: projectIds },
      },
      data: {
        included_in_training: true,
        included_in_training_at: new Date(),
        last_retrain_error: null,
      },
    });
  }

  async markRetrainAttemptFailed(
    projectIds: string[],
    errorMessage: string,
  ): Promise<void> {
    if (projectIds.length === 0) {
      return;
    }

    await this.prisma.training_Data.updateMany({
      where: {
        project_id: { in: projectIds },
      },
      data: {
        last_retrain_attempt_at: new Date(),
        last_retrain_error: errorMessage,
      },
    });
  }
}
