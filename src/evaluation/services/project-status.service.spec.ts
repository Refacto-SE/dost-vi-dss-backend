import { Test, TestingModule } from "@nestjs/testing";
import { ProjectStatusService } from "@/evaluation/services/project-status.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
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

  it("clears repayment_rate when status is INPROGRESS", async () => {
    projectService.updateStatus.mockResolvedValue({});

    const result = await service.updateStatus("project-123", {
      status: ProjectStatus.INPROGRESS,
      repayment_rate: 55,
    });

    expect(projectService.updateStatus).toHaveBeenCalledWith("project-123", {
      status: ProjectStatus.INPROGRESS,
      repayment_rate: null,
    });
    expect(result).toEqual({ message: "Project status updated successfully" });
  });

  it("passes repayment_rate through for terminal statuses", async () => {
    projectService.updateStatus.mockResolvedValue({});

    const result = await service.updateStatus("project-123", {
      status: ProjectStatus.GRADUATED,
      repayment_rate: 91.5,
    });

    expect(projectService.updateStatus).toHaveBeenCalledWith("project-123", {
      status: ProjectStatus.GRADUATED,
      repayment_rate: 91.5,
    });
    expect(result).toEqual({ message: "Project status updated successfully" });
  });
});
