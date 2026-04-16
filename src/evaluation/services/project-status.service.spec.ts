import { Test, TestingModule } from "@nestjs/testing";
import { ProjectStatusService } from "@/evaluation/services/project-status.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { ProjectStatus } from "@/generated/prisma/enums";

describe("ProjectStatusService", () => {
  let service: ProjectStatusService;
  let projectService: { updateStatus: jest.Mock };
  let trainingData: { recordProjectOutcome: jest.Mock };

  beforeEach(async () => {
    projectService = {
      updateStatus: jest.fn(),
    };

    trainingData = {
      recordProjectOutcome: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectStatusService,
        {
          provide: ProjectProposalService,
          useValue: projectService,
        },
        {
          provide: TrainingDataService,
          useValue: trainingData,
        },
      ],
    }).compile();

    service = module.get<ProjectStatusService>(ProjectStatusService);
  });

  it("should clear repayment_rate when status is INPROGRESS", async () => {
    projectService.updateStatus.mockResolvedValue({});

    const result = await service.updateStatus("project-123", {
      status: ProjectStatus.INPROGRESS,
      repayment_rate: 55,
    });

    expect(projectService.updateStatus).toHaveBeenCalledWith("project-123", {
      status: ProjectStatus.INPROGRESS,
      repayment_rate: null,
    });
    expect(trainingData.recordProjectOutcome).not.toHaveBeenCalled();
    expect(result).toEqual({ message: "Project status updated successfully" });
  });

  it("should pass repayment_rate and record outcome for terminal statuses", async () => {
    projectService.updateStatus.mockResolvedValue({});
    trainingData.recordProjectOutcome.mockResolvedValue({
      retrainingTriggered: false,
    });

    const result = await service.updateStatus("project-123", {
      status: ProjectStatus.GRADUATED,
      repayment_rate: 91.5,
    });

    expect(projectService.updateStatus).toHaveBeenCalledWith("project-123", {
      status: ProjectStatus.GRADUATED,
      repayment_rate: 91.5,
    });
    expect(trainingData.recordProjectOutcome).toHaveBeenCalledWith(
      "project-123",
      1,
    );
    expect(result).toEqual({ message: "Project status updated successfully" });
  });

  it("should return retraining message when retraining is triggered", async () => {
    projectService.updateStatus.mockResolvedValue({});
    trainingData.recordProjectOutcome.mockResolvedValue({
      retrainingTriggered: true,
    });

    const result = await service.updateStatus("project-123", {
      status: ProjectStatus.TERMINATED,
      repayment_rate: 10,
    });

    expect(trainingData.recordProjectOutcome).toHaveBeenCalledWith(
      "project-123",
      0,
    );
    expect(result).toEqual({
      message: "Project status updated and retraining triggered",
      retraining_triggered: true,
    });
  });
});
