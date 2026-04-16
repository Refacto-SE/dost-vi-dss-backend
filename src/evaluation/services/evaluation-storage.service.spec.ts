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
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => unknown) => callback(txMock),
    );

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
      ],
    }).compile();

    service = module.get<EvaluationStorageService>(EvaluationStorageService);
  });

  it("creates a new proponent instance for each upload even with same email", async () => {
    proponentRepoMock.create
      .mockResolvedValueOnce({ id: "prop-1", email: "juan@example.com" })
      .mockResolvedValueOnce({ id: "prop-2", email: "juan@example.com" });
    projectRepoMock.create
      .mockResolvedValueOnce({ id: "project-1" })
      .mockResolvedValueOnce({ id: "project-2" });
    evaluationAggregateRepoMock.createEvaluationAggregate.mockResolvedValue(
      undefined,
    );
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
    expect(proponentRepoMock.create).toHaveBeenNthCalledWith(
      1,
      {
        name: "Juan Dela Cruz",
        email: "juan@example.com",
        address: "Manila",
        contact_number: "09171234567",
      },
      txMock,
    );
    expect(proponentRepoMock.create).toHaveBeenNthCalledWith(
      2,
      {
        name: "Juan Dela Cruz",
        email: "juan@example.com",
        address: "Manila",
        contact_number: "09171234567",
      },
      txMock,
    );

    expect(projectRepoMock.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ proponent_id: "prop-1" }),
      txMock,
    );
    expect(projectRepoMock.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ proponent_id: "prop-2" }),
      txMock,
    );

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
});
