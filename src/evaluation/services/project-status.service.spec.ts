import { Test, TestingModule } from "@nestjs/testing";
import { ProjectStatusService } from "@/evaluation/services/project-status.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { ProjectStatus } from "@/generated/prisma/enums";

describe("ProjectStatusService", () => {
  let service: ProjectStatusService;
  let projectService: { updateStatus: jest.Mock };

  beforeEach(async () => {
    projectService = {
      updateStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectStatusService,
        {
          provide: ProjectProposalService,
          useValue: projectService,
        },
      ],
    }).compile();

    service = module.get<ProjectStatusService>(ProjectStatusService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("updateStatus", () => {
    it("updates status without training data when status is INPROGRESS", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);
  it("clears repayment_rate when status is INPROGRESS", async () => {
    projectService.updateStatus.mockResolvedValue({});

      const result = await service.updateStatus("project-1", {
        status: ProjectStatus.INPROGRESS,
      });

    expect(projectService.updateStatus).toHaveBeenCalledWith("project-123", {
      status: ProjectStatus.INPROGRESS,
      repayment_rate: null,
    });
    expect(result).toEqual({ message: "Project status updated successfully" });
  });

    it("records successful outcome for GRADUATED", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);
      trainingData.recordProjectOutcome.mockResolvedValue({
        retrainingTriggered: false,
        trainingCount: 10,
      });

      const result = await service.updateStatus("project-1", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 100,
      });

      expect(trainingData.recordProjectOutcome).toHaveBeenCalledWith(
        "project-1",
        1,
      );
      expect(result).toEqual({
        message: "Project status updated successfully",
      });
    });

    it("records unsuccessful outcome for TERMINATED/WITHDRAWN", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);
      trainingData.recordProjectOutcome.mockResolvedValue({
        retrainingTriggered: false,
        trainingCount: 11,
      });

      await service.updateStatus("project-1", {
        status: ProjectStatus.TERMINATED,
        repayment_rate: 0,
      });
      await service.updateStatus("project-2", {
        status: ProjectStatus.WITHDRAWN,
        repayment_rate: 0,
      });

      expect(trainingData.recordProjectOutcome).toHaveBeenNthCalledWith(
        1,
        "project-1",
        0,
      );
      expect(trainingData.recordProjectOutcome).toHaveBeenNthCalledWith(
        2,
        "project-2",
        0,
      );
    });

    it("returns retraining message when threshold was reached", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);
      trainingData.recordProjectOutcome.mockResolvedValue({
        retrainingTriggered: true,
        trainingCount: 50,
      });

      const result = await service.updateStatus("project-1", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 100,
      });

      expect(result).toEqual({
        message: "Project status updated and retraining triggered",
        retraining_triggered: true,
      });
    });

    it("propagates updateStatus errors", async () => {
      projectService.updateStatus.mockRejectedValue(new Error("Update failed"));

      await expect(
        service.updateStatus("project-1", {
          status: ProjectStatus.INPROGRESS,
        }),
      ).rejects.toThrow("Update failed");
      expect(trainingData.recordProjectOutcome).not.toHaveBeenCalled();
    });
  });
});
