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
    it("should normalize repayment_rate to null when status is INPROGRESS", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);

      const result = await service.updateStatus("project-1", {
        status: ProjectStatus.INPROGRESS,
      });

      expect(projectService.updateStatus).toHaveBeenCalledWith("project-1", {
        status: ProjectStatus.INPROGRESS,
        repayment_rate: null,
      });

      expect(result).toEqual({
        message: "Project status updated successfully",
      });
    });

    it("should pass repayment_rate when status is not INPROGRESS", async () => {
      projectService.updateStatus.mockResolvedValue(undefined);

      const result = await service.updateStatus("project-1", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 100,
      });

      expect(projectService.updateStatus).toHaveBeenCalledWith("project-1", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 100,
      });

      expect(result).toEqual({
        message: "Project status updated successfully",
      });
    });

    it("should propagate errors from projectService", async () => {
      projectService.updateStatus.mockRejectedValue(new Error("Update failed"));

      await expect(
        service.updateStatus("project-1", {
          status: ProjectStatus.INPROGRESS,
        }),
      ).rejects.toThrow("Update failed");
    });
  });
});
