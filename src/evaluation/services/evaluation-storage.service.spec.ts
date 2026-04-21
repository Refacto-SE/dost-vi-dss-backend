import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationStorageService } from "@/evaluation/services/evaluation-storage.service";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { ProponentRepository } from "@/project-proposal/repositories/proponent.repository";
import { EvaluationAggregateRepository } from "@/evaluation/repositories/evaluation-aggregate.repository";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";
import { SystemConfigService } from "@/system-config/system-config.service";
import { StatusLabelClassifierService } from "@/evaluation/services/status-label-classifier.service";
import { STATUS_LABELS } from "@/evaluation/constants/status-label.constants";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { BadRequestException } from "@nestjs/common";

describe("EvaluationStorageService", () => {
  let service: EvaluationStorageService;

  const txMock = {};
  const prismaMock = {
    $transaction: jest.fn(),
  };
  const projectRepoMock = {
    create: jest.fn(),
  };
  const proponentRepoMock = {
    create: jest.fn(),
  };
  const evaluationAggregateRepoMock = {
    createEvaluationAggregate: jest.fn(),
  };
  const systemConfigServiceMock = {
    getThresholdSettings: jest.fn(),
  };
  const statusLabelClassifierMock = {
    classify: jest.fn(),
  };
  const trainingDataServiceMock = {
    createFromEvaluation: jest.fn(),
  };

  const mlResponse: MLResponseDto = {
    proponent: {
      name: "Juan Dela Cruz",
      email: "juan@example.com",
      address: "Manila",
      contact_number: "09171234567",
    },
    project: {
      project_title: "AgriBoost",
      budget: "1000000",
      sector: "Agriculture",
    },
    sections: [],
    meta_evaluation: {
      overall_success_rate: 85,
      overall_confidence: 90,
      status_label: "High Potential",
      recommendationSummary: "Proceed with pilot testing.",
    },
    analysis_summary: {
      strengths: "Strong team",
      areas_for_attention: "Market validation",
      market_assessment: "Promising",
    },
    record: {
      profit_status: "profit",
      organization_type: "corporation",
      enterprise_type: "medium",
      years_operated: 5,
      total_workers: 12,
      ifund: 500000,
      total_project_cost: 1200000,
      proponent_equity: 200000,
      marketing_aspect: "Strong market plan",
      technological_aspect: "Validated technology",
      financial_aspect: "Healthy projections",
      management_aspect: "Experienced leadership",
      socio_economic_aspect: "Good community impact",
      environmental_aspect: "Low environmental risk",
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => unknown) => callback(txMock),
    );

    systemConfigServiceMock.getThresholdSettings.mockResolvedValue({
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });

    statusLabelClassifierMock.classify.mockReturnValue(
      STATUS_LABELS.LIKELY_SUCCESSFUL,
    );

    trainingDataServiceMock.createFromEvaluation.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationStorageService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ProjectRepository, useValue: projectRepoMock },
        { provide: ProponentRepository, useValue: proponentRepoMock },
        {
          provide: EvaluationAggregateRepository,
          useValue: evaluationAggregateRepoMock,
        },
        {
          provide: SystemConfigService,
          useValue: systemConfigServiceMock,
        },
        {
          provide: StatusLabelClassifierService,
          useValue: statusLabelClassifierMock,
        },
        {
          provide: TrainingDataService,
          useValue: trainingDataServiceMock,
        },
      ],
    }).compile();

    service = module.get<EvaluationStorageService>(EvaluationStorageService);
  });

  it("stores a canonical training row after persisting the evaluation aggregate", async () => {
    proponentRepoMock.create.mockResolvedValue({ id: "prop-1" });
    projectRepoMock.create.mockResolvedValue({
      id: "project-1",
      status: "INPROGRESS",
      repayment_rate: null,
    });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockResolvedValue(
      undefined,
    );
    trainingDataServiceMock.createFromEvaluation.mockResolvedValue(undefined);
    systemConfigServiceMock.getThresholdSettings.mockResolvedValue({
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });
    statusLabelClassifierMock.classify.mockReturnValue(
      STATUS_LABELS.LIKELY_SUCCESSFUL,
    );

    await service.storeEvaluationResults("evaluator-1", mlResponse);

    expect(trainingDataServiceMock.createFromEvaluation).toHaveBeenCalledWith(
      {
        projectId: "project-1",
        record: mlResponse.record,
        projectStatusSnapshot: "INPROGRESS",
      },
      txMock,
    );
  });

  it("creates a new proponent instance for each upload even with the same email", async () => {
    proponentRepoMock.create
      .mockResolvedValueOnce({ id: "prop-1", email: "juan@example.com" })
      .mockResolvedValueOnce({ id: "prop-2", email: "juan@example.com" });
    projectRepoMock.create
      .mockResolvedValueOnce({
        id: "project-1",
        status: "INPROGRESS",
        repayment_rate: null,
      })
      .mockResolvedValueOnce({
        id: "project-2",
        status: "INPROGRESS",
        repayment_rate: null,
      });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockResolvedValue(
      undefined,
    );
    trainingDataServiceMock.createFromEvaluation.mockResolvedValue(undefined);
    systemConfigServiceMock.getThresholdSettings.mockResolvedValue({
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });
    statusLabelClassifierMock.classify.mockReturnValue(
      STATUS_LABELS.LIKELY_SUCCESSFUL,
    );

    await service.storeEvaluationResults("evaluator-1", mlResponse);
    await service.storeEvaluationResults("evaluator-1", mlResponse);

    expect(proponentRepoMock.create).toHaveBeenCalledTimes(2);
    expect(statusLabelClassifierMock.classify).toHaveBeenCalledWith(85, {
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });
    expect(
      evaluationAggregateRepoMock.createEvaluationAggregate,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        metaEvaluation: expect.objectContaining({
          status_label: STATUS_LABELS.LIKELY_SUCCESSFUL,
        }),
      }),
      txMock,
    );
  });

  it("maps ML response into aggregate payload and returns success response", async () => {
    proponentRepoMock.create.mockResolvedValue({ id: "prop-1" });
    projectRepoMock.create.mockResolvedValue({ id: "project-1" });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockResolvedValue(
      undefined,
    );

    const result = await service.storeEvaluationResults(
      "evaluator-1",
      mlResponse,
    );

    expect(projectRepoMock.create).toHaveBeenCalledWith(
      {
        proponent_id: "prop-1",
        project_title: "AgriBoost",
        budget: "1000000",
        sector: "Agriculture",
        status: "INPROGRESS",
      },
      txMock,
    );

    expect(
      evaluationAggregateRepoMock.createEvaluationAggregate,
    ).toHaveBeenCalledWith(
      {
        projectId: "project-1",
        evaluatorId: "evaluator-1",
        metaEvaluation: {
          overall_success_rate: 85,
          overall_confidence: 90,
          status_label: STATUS_LABELS.LIKELY_SUCCESSFUL,
        },
        analysisSummary: {
          strengths: "Strong team",
          areas_for_attention: "Market validation",
          market_assessment: "Promising",
        },
        aiSummary: {
          content: "Proceed with pilot testing.",
        },
        sections: [],
      },
      txMock,
    );

    expect(result).toEqual({
      projectId: "project-1",
      message: "Evaluation completed successfully",
    });
  });

  it("passes transaction timeout options to prisma", async () => {
    proponentRepoMock.create.mockResolvedValue({ id: "prop-1" });
    projectRepoMock.create.mockResolvedValue({ id: "project-1" });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockResolvedValue(
      undefined,
    );

    await service.storeEvaluationResults("evaluator-1", mlResponse);

    expect(prismaMock.$transaction).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({
        maxWait: 15000,
        timeout: 15000,
      }),
    );
  });

  it("propagates errors when aggregate persistence fails", async () => {
    proponentRepoMock.create.mockResolvedValue({ id: "prop-1" });
    projectRepoMock.create.mockResolvedValue({ id: "project-1" });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockRejectedValue(
      new Error("Aggregate create failed"),
    );

    await expect(
      service.storeEvaluationResults("evaluator-1", mlResponse),
    ).rejects.toThrow("Aggregate create failed");
  });

  it("fails fast when ML response does not include retraining record", async () => {
    const invalidResponse = {
      ...mlResponse,
      record: undefined,
    } as unknown as MLResponseDto;

    await expect(
      service.storeEvaluationResults("evaluator-1", invalidResponse),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
