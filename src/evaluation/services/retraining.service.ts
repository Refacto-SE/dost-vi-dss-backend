import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";
import { randomUUID } from "node:crypto";
import { Training_Data } from "@/generated/prisma/client";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { RetrainPayloadMapper } from "@/evaluation/mappers";
import { DATA_QUALITY_ERROR_PREFIX } from "@/evaluation/repositories/training-data.repository";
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

    if (effectiveBatchSize !== this.batchSize) {
      this.logger.warn(
        `Effective batch size adjusted to ${effectiveBatchSize} (configured RETRAIN_BATCH_SIZE=${this.batchSize} is below RETRAIN_MIN_ELIGIBLE_RECORDS=${this.minEligibleRecords}).`,
      );
    }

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

    // Quarantine records whose feature aspect texts are blank — one bad row
    // must never crash the entire batch or block valid records from training.
    const validRecords = records.filter((r) =>
      RetrainingService.isAspectTextComplete(r),
    );
    const invalidRecords = records.filter(
      (r) => !RetrainingService.isAspectTextComplete(r),
    );

    if (invalidRecords.length > 0) {
      const invalidIds = invalidRecords.map((r) => r.project_id);
      const dataQualityError = `${DATA_QUALITY_ERROR_PREFIX}Training record has blank feature aspect text; manual correction required.`;
      this.logger.error(
        `Quarantining ${invalidRecords.length} training record(s) with blank aspect text ` +
          `(project IDs: ${invalidIds.join(", ")}). ` +
          `These records are permanently excluded from retraining until the data is corrected.`,
      );
      await this.trainingDataService.markRetrainAttemptFailed(
        invalidIds,
        dataQualityError,
      );
    }

    if (validRecords.length === 0) {
      this.logger.log(
        "No valid records remain after quarantine. Skipping retraining.",
      );
      return { triggered: false, eligibleCount, processedCount: 0 };
    }

    if (validRecords.length < this.minEligibleRecords) {
      const claimReleaseMessage =
        "Skipping retraining after quarantine: valid records are below minimum threshold.";
      await this.trainingDataService.markRetrainAttemptFailed(
        validRecords.map((r) => r.project_id),
        claimReleaseMessage,
      );
      this.logger.log(
        `Skipping retraining. Valid records ${validRecords.length} below minimum ${this.minEligibleRecords}.`,
      );
      return { triggered: false, eligibleCount, processedCount: 0 };
    }

    const projectIds = validRecords.map((record) => record.project_id);
    const modeLabelsByProjectId =
      await this.feedbackService.getModeLabelsForProjects(projectIds);

    try {
      const payload = RetrainPayloadMapper.toRequest(
        validRecords,
        modeLabelsByProjectId,
      );

      const retrainResult = await this.mlClientService.retrainModel(payload);

      if (retrainResult.retrain_executed === false) {
        const skipMessage =
          "Retrain call returned non-executed mode (dry-run/mock); records remain eligible.";

        this.logger.warn(
          `${skipMessage} These records will be re-attempted on the next scheduled run (intentional when ML_RETRAIN_DRY_RUN or ML_RETRAIN_MOCK_ON_FAILURE is enabled).`,
        );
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

  /**
   * Returns true when every one of the 6 feature aspect text fields on the
   * training record is a non-blank string.  A blank field means the evaluation
   * data was stored incorrectly and the record cannot be used for retraining.
   */
  private static isAspectTextComplete(record: Training_Data): boolean {
    return [
      record.marketing_aspect,
      record.technological_aspect,
      record.financial_aspect,
      record.management_aspect,
      record.socio_economic_aspect,
      record.environmental_aspect,
    ].every((text) => typeof text === "string" && text.trim().length > 0);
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
