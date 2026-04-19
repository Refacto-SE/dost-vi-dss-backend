import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";
import { randomUUID } from "node:crypto";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { RetrainPayloadMapper } from "@/evaluation/mappers";
import {
  DEFAULT_RETRAIN_BATCH_SIZE,
  DEFAULT_RETRAIN_MIN_ELIGIBLE_RECORDS,
} from "@/evaluation/constants/retraining.constants";

@Injectable()
export class RetrainingService {
  private readonly logger = new Logger(RetrainingService.name);
  private readonly minEligibleRecords: number;
  private readonly batchSize: number;

  constructor(
    private readonly trainingDataService: TrainingDataService,
    private readonly feedbackService: FeedbackService,
    private readonly mlClientService: MLClientService,
    private readonly configService: ConfigService,
  ) {
    this.minEligibleRecords = this.parsePositiveInt(
      this.configService.get<string>("RETRAIN_MIN_ELIGIBLE_RECORDS"),
      DEFAULT_RETRAIN_MIN_ELIGIBLE_RECORDS,
    );
    this.batchSize = this.parsePositiveInt(
      this.configService.get<string>("RETRAIN_BATCH_SIZE"),
      DEFAULT_RETRAIN_BATCH_SIZE,
    );

    if (this.batchSize < this.minEligibleRecords) {
      this.logger.warn(
        `RETRAIN_BATCH_SIZE (${this.batchSize}) is lower than RETRAIN_MIN_ELIGIBLE_RECORDS (${this.minEligibleRecords}); using minimum as effective batch size.`,
      );
    }
  }

  @Cron(process.env.RETRAIN_CRON ?? CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async runScheduledRetraining(): Promise<void> {
    try {
      await this.processEligibleRetrainingBatch();
    } catch (error) {
      this.logger.error(
        `Scheduled retraining failed: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  async processEligibleRetrainingBatch(): Promise<{
    triggered: boolean;
    eligibleCount: number;
    processedCount: number;
  }> {
    const eligibleCount =
      await this.trainingDataService.getEligibleTrainingDataCount();

    if (eligibleCount < this.minEligibleRecords) {
      this.logger.log(
        `Skipping retraining. Eligible records ${eligibleCount} below minimum ${this.minEligibleRecords}.`,
      );
      return {
        triggered: false,
        eligibleCount,
        processedCount: 0,
      };
    }

    const effectiveBatchSize = Math.max(
      this.batchSize,
      this.minEligibleRecords,
    );
    const claimToken = randomUUID();
    const records = await this.trainingDataService.claimEligibleTrainingData(
      effectiveBatchSize,
      claimToken,
    );

    if (records.length === 0) {
      return {
        triggered: false,
        eligibleCount,
        processedCount: 0,
      };
    }

    if (records.length < this.minEligibleRecords) {
      const claimReleaseMessage =
        "Skipping retraining after claim because claimed records are below minimum threshold.";
      await this.trainingDataService.markRetrainAttemptFailed(
        records.map((record) => record.project_id),
        claimReleaseMessage,
      );

      this.logger.log(
        `Skipping retraining. Claimed records ${records.length} below minimum ${this.minEligibleRecords}.`,
      );

      return {
        triggered: false,
        eligibleCount,
        processedCount: 0,
      };
    }

    const projectIds = records.map((record) => record.project_id);
    const modeLabelsByProjectId =
      await this.feedbackService.getModeLabelsForProjects(projectIds);

    try {
      const payload = RetrainPayloadMapper.toRequest(
        records,
        modeLabelsByProjectId,
      );

      const retrainResult = await this.mlClientService.retrainModel(payload);

      if (retrainResult.retrain_executed === false) {
        const skipMessage =
          "Retrain call returned non-executed mode (dry-run/mock); records remain eligible.";

        this.logger.warn(skipMessage);
        await this.trainingDataService.markRetrainAttemptFailed(
          projectIds,
          skipMessage,
        );

        return {
          triggered: false,
          eligibleCount,
          processedCount: 0,
        };
      }

      await this.trainingDataService.markRecordsIncluded(projectIds);

      this.logger.log(
        `Retraining completed successfully for ${payload.records.length} project records.`,
      );

      return {
        triggered: true,
        eligibleCount,
        processedCount: payload.records.length,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown retraining error";

      await this.trainingDataService.markRetrainAttemptFailed(
        projectIds,
        message,
      );

      throw error;
    }
  }

  private parsePositiveInt(
    value: string | undefined,
    fallback: number,
  ): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return fallback;
    }

    return Math.floor(parsed);
  }
}
