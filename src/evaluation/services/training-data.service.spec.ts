import { Test, TestingModule } from "@nestjs/testing";
import { InternalServerErrorException } from "@nestjs/common";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { TrainingDataRepository } from "@/evaluation/repositories/training-data.repository";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { ProjectStatus } from "@/generated/prisma/client";

describe("TrainingDataService", () => {
  let service: TrainingDataService;
  let trainingDataRepo: {
    create: jest.Mock;
    findByProjectId: jest.Mock;
    updateOutcomeSnapshot: jest.Mock;
    count: jest.Mock;
    countEligibleUnincluded: jest.Mock;
    findEligibleForRetraining: jest.Mock;
    claimEligibleForRetraining: jest.Mock;
    markAsIncluded: jest.Mock;
    markRetrainAttemptFailed: jest.Mock;
  };
  let projectRepo: {
    findById: jest.Mock;
  };

  beforeEach(async () => {
    trainingDataRepo = {
      create: jest.fn(),
      findByProjectId: jest.fn(),
      updateOutcomeSnapshot: jest.fn(),
      count: jest.fn(),
      countEligibleUnincluded: jest.fn(),
      findEligibleForRetraining: jest.fn(),
      claimEligibleForRetraining: jest.fn(),
      markAsIncluded: jest.fn(),
      markRetrainAttemptFailed: jest.fn(),
    };
    projectRepo = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrainingDataService,
        {
          provide: TrainingDataRepository,
          useValue: trainingDataRepo,
        },
        {
          provide: ProjectRepository,
          useValue: projectRepo,
        },
      ],
    }).compile();

    service = module.get<TrainingDataService>(TrainingDataService);
  });

  it("creates one canonical training row per project evaluation", async () => {
    trainingDataRepo.create.mockResolvedValue({});

    await service.createFromEvaluation({
      projectId: "project-1",
      record: {
        profit_status: "profit",
        organization_type: "corporation",
        enterprise_type: "medium",
        years_operated: 5,
        total_workers: 12,
        ifund: 500000,
        total_project_cost: 1200000,
        proponent_equity: 200000,
        marketing_aspect: "Marketing",
        technological_aspect: "Technology",
        financial_aspect: "Financial",
        management_aspect: "Management",
        socio_economic_aspect: "Socio",
        environmental_aspect: "Environmental",
      },
      projectStatusSnapshot: ProjectStatus.INPROGRESS,
      repaymentRateSnapshot: null,
    });

    expect(trainingDataRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        project_id: "project-1",
        project_status_snapshot: ProjectStatus.INPROGRESS,
        repayment_rate_snapshot: null,
      }),
      undefined,
    );
  });

  it("syncs project outcome snapshots onto the canonical training row", async () => {
    projectRepo.findById.mockResolvedValue({
      id: "project-1",
      status: ProjectStatus.GRADUATED,
      repayment_rate: 91.5,
    });
    trainingDataRepo.findByProjectId.mockResolvedValue({
      project_id: "project-1",
    });
    trainingDataRepo.updateOutcomeSnapshot.mockResolvedValue({});

    await service.syncProjectOutcomeSnapshot("project-1");

    expect(trainingDataRepo.updateOutcomeSnapshot).toHaveBeenCalledWith(
      "project-1",
      {
        project_status_snapshot: ProjectStatus.GRADUATED,
        repayment_rate_snapshot: 91.5,
      },
    );
  });

  it("fails loudly when syncing outcome for a project without training data", async () => {
    projectRepo.findById.mockResolvedValue({
      id: "project-1",
      status: ProjectStatus.TERMINATED,
      repayment_rate: 10,
    });
    trainingDataRepo.findByProjectId.mockResolvedValue(null);

    await expect(
      service.syncProjectOutcomeSnapshot("project-1"),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
