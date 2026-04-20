import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { RetrainingService } from "@/evaluation/services/retraining.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import {
  ProjectStatus,
  SuccessLabel,
  Training_Data,
} from "@/generated/prisma/client";

describe("RetrainingService", () => {
  let service: RetrainingService;
  let trainingDataService: {
    getEligibleTrainingDataCount: jest.Mock;
    claimEligibleTrainingData: jest.Mock;
    markRecordsIncluded: jest.Mock;
    markRetrainAttemptFailed: jest.Mock;
  };
  let feedbackService: {
    getModeLabelsForProjects: jest.Mock;
  };
  let mlClientService: { retrainModel: jest.Mock };

  const eligibleRecord = {
    id: "td-1",
    project_id: "project-1",
    profit_status: "profit",
    organization_type: "corporation",
    enterprise_type: "medium",
    years_operated: 5,
    total_workers: 12,
    ifund: 500000,
    total_project_cost: 1200000,
    proponent_equity: 200000,
    marketing_aspect: "Marketing text",
    technological_aspect: "Technology text",
    financial_aspect: "Financial text",
    management_aspect: "Management text",
    socio_economic_aspect: "Socio text",
    environmental_aspect: "Environmental text",
    project_status_snapshot: ProjectStatus.GRADUATED,
    repayment_rate_snapshot: 91.5,
    included_in_training: false,
    included_in_training_at: null,
    last_retrain_attempt_at: null,
    last_retrain_error: null,
    created_at: new Date("2026-04-18T00:00:00.000Z"),
    updated_at: new Date("2026-04-18T00:00:00.000Z"),
  } satisfies Training_Data;

  beforeEach(async () => {
    trainingDataService = {
      getEligibleTrainingDataCount: jest.fn(),
      claimEligibleTrainingData: jest.fn(),
      markRecordsIncluded: jest.fn(),
      markRetrainAttemptFailed: jest.fn(),
    };
    feedbackService = {
      getModeLabelsForProjects: jest.fn(),
    };
    mlClientService = {
      retrainModel: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RetrainingService,
        {
          provide: TrainingDataService,
          useValue: trainingDataService,
        },
        {
          provide: FeedbackService,
          useValue: feedbackService,
        },
        {
          provide: MLClientService,
          useValue: mlClientService,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === "RETRAIN_MIN_ELIGIBLE_RECORDS") {
                return "1";
              }

              if (key === "RETRAIN_BATCH_SIZE") {
                return "25";
              }

              return undefined;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<RetrainingService>(RetrainingService);
  });

  it("skips retraining when there are not enough eligible rows", async () => {
    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(0);

    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: false,
      eligibleCount: 0,
      processedCount: 0,
    });
    expect(
      trainingDataService.claimEligibleTrainingData,
    ).not.toHaveBeenCalled();
  });

  it("retries only eligible unincluded rows and marks them included after success", async () => {
    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(1);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      eligibleRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(
      new Map([
        [
          "project-1",
          {
            marketing_label: SuccessLabel.High,
            technological_label: SuccessLabel.Medium,
            financial_label: SuccessLabel.High,
            management_label: SuccessLabel.High,
            socio_economic_label: SuccessLabel.High,
            environmental_label: SuccessLabel.Medium,
          },
        ],
      ]),
    );
    mlClientService.retrainModel.mockResolvedValue({ message: "ok" });

    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: true,
      eligibleCount: 1,
      processedCount: 1,
    });
    expect(trainingDataService.claimEligibleTrainingData).toHaveBeenCalled();
    expect(trainingDataService.markRecordsIncluded).toHaveBeenCalledWith([
      "project-1",
    ]);
    expect(trainingDataService.markRetrainAttemptFailed).not.toHaveBeenCalled();
  });

  it("records the retrain failure and does not mark rows as included", async () => {
    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(1);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      eligibleRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(
      new Map([
        [
          "project-1",
          {
            marketing_label: SuccessLabel.High,
            technological_label: SuccessLabel.Medium,
            financial_label: SuccessLabel.High,
            management_label: SuccessLabel.High,
            socio_economic_label: SuccessLabel.High,
            environmental_label: SuccessLabel.Medium,
          },
        ],
      ]),
    );
    mlClientService.retrainModel.mockRejectedValue(new Error("ml failure"));

    await expect(service.processEligibleRetrainingBatch()).rejects.toThrow(
      "ml failure",
    );
    expect(trainingDataService.markRetrainAttemptFailed).toHaveBeenCalledWith(
      ["project-1"],
      "ml failure",
    );
    expect(trainingDataService.markRecordsIncluded).not.toHaveBeenCalled();
  });

  it("still retrains when project has no feedback mode labels", async () => {
    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(1);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      eligibleRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(new Map());
    mlClientService.retrainModel.mockResolvedValue({ message: "ok" });

    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: true,
      eligibleCount: 1,
      processedCount: 1,
    });

    expect(mlClientService.retrainModel).toHaveBeenCalledTimes(1);
    // When no feedback mode labels exist the mapper should emit null for all
    // 6 aspect labels and rely solely on the repayment_rate as the training signal.
    expect(mlClientService.retrainModel).toHaveBeenCalledWith(
      expect.objectContaining({
        records: expect.arrayContaining([
          expect.objectContaining({
            labels: expect.objectContaining({
              marketing_aspect: null,
              technological_aspect: null,
              financial_aspect: null,
              management_aspect: null,
              socio_economic_aspect: null,
              environmental_aspect: null,
              repayment_rate: eligibleRecord.repayment_rate_snapshot,
            }),
          }),
        ]),
      }),
    );
    expect(trainingDataService.markRecordsIncluded).toHaveBeenCalledWith([
      "project-1",
    ]);
  });

  it("does not mark records included when retrain response indicates non-executed mode", async () => {
    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(1);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      eligibleRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(new Map());
    mlClientService.retrainModel.mockResolvedValue({
      message: "dry-run",
      retrain_executed: false,
    });

    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: false,
      eligibleCount: 1,
      processedCount: 0,
    });

    expect(trainingDataService.markRecordsIncluded).not.toHaveBeenCalled();
    expect(trainingDataService.markRetrainAttemptFailed).toHaveBeenCalledWith(
      ["project-1"],
      "Retrain call returned non-executed mode (dry-run/mock); records remain eligible.",
    );
  });

  it("permanently quarantines records with blank aspect text instead of crashing the batch", async () => {
    const badRecord = {
      ...eligibleRecord,
      id: "td-bad",
      project_id: "project-bad",
      technological_aspect: "", // blank — should be quarantined
    } satisfies Training_Data;

    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(1);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      badRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(new Map());
    mlClientService.retrainModel.mockResolvedValue({ message: "ok" });

    // No exception should propagate — the bad record is quarantined and the
    // batch returns "not triggered" because no valid records remain.
    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: false,
      eligibleCount: 1,
      processedCount: 0,
    });

    // Bad record must be marked with the DATA_QUALITY_ERROR: prefix so the
    // eligibility query permanently excludes it on future runs.
    expect(trainingDataService.markRetrainAttemptFailed).toHaveBeenCalledWith(
      ["project-bad"],
      expect.stringContaining("DATA_QUALITY_ERROR:"),
    );
    expect(mlClientService.retrainModel).not.toHaveBeenCalled();
    expect(trainingDataService.markRecordsIncluded).not.toHaveBeenCalled();
  });

  it("retains valid records in the batch when a sibling record is quarantined", async () => {
    const badRecord = {
      ...eligibleRecord,
      id: "td-bad",
      project_id: "project-bad",
      socio_economic_aspect: "   ", // whitespace-only — should be quarantined
    } satisfies Training_Data;

    trainingDataService.getEligibleTrainingDataCount.mockResolvedValue(2);
    trainingDataService.claimEligibleTrainingData.mockResolvedValue([
      eligibleRecord,
      badRecord,
    ]);
    feedbackService.getModeLabelsForProjects.mockResolvedValue(new Map());
    mlClientService.retrainModel.mockResolvedValue({ message: "ok" });

    await expect(service.processEligibleRetrainingBatch()).resolves.toEqual({
      triggered: true,
      eligibleCount: 2,
      processedCount: 1, // only the valid record
    });

    // Bad sibling is quarantined permanently.
    expect(trainingDataService.markRetrainAttemptFailed).toHaveBeenCalledWith(
      ["project-bad"],
      expect.stringContaining("DATA_QUALITY_ERROR:"),
    );

    // Valid record is marked included.
    expect(trainingDataService.markRecordsIncluded).toHaveBeenCalledWith([
      "project-1",
    ]);

    // ML was called with only the valid record.
    expect(mlClientService.retrainModel).toHaveBeenCalledWith(
      expect.objectContaining({
        records: expect.arrayContaining([
          expect.objectContaining({
            features: expect.objectContaining({
              socio_economic_aspect: eligibleRecord.socio_economic_aspect,
            }),
          }),
        ]),
      }),
    );
  });
});
