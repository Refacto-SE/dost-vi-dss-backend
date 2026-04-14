import { Test, TestingModule } from "@nestjs/testing";
import { ProjectStatus } from "@/generated/prisma/enums";
import { ProjectUpdateService } from "@/project-proposal/services/project-update.service";
import { ProjectRepository } from "@/project-proposal/repositories";
import { ProjectProposalMapper } from "@/project-proposal/mappers";

describe("ProjectUpdateService", () => {
  let service: ProjectUpdateService;
  let projectRepo: {
    update: jest.Mock;
    updateSummary: jest.Mock;
  };

  beforeEach(async () => {
    projectRepo = {
      update: jest.fn(),
      updateSummary: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectUpdateService,
        {
          provide: ProjectRepository,
          useValue: projectRepo,
        },
      ],
    }).compile();

    service = module.get<ProjectUpdateService>(ProjectUpdateService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  describe("updateProject", () => {
    it("should map dto and update project", async () => {
      const projectId = "550e8400-e29b-41d4-a716-446655440000";
      const updateDto = {
        project_title: "Updated Project Title",
        budget: "920000",
        sector: "Agriculture",
        status: ProjectStatus.INPROGRESS,
      };

      const mappedData = {
        project_title: "Updated Project Title",
        budget: "920000",
        sector: "Agriculture",
        status: ProjectStatus.INPROGRESS,
      };

      const updatedProject = {
        id: projectId,
        proponent_id: "770e8400-e29b-41d4-a716-446655440002",
        ...mappedData,
      };

      const mapperSpy = jest
        .spyOn(ProjectProposalMapper, "toUpdateData")
        .mockReturnValue(mappedData);

      projectRepo.update.mockResolvedValue(updatedProject);

      const result = await service.updateProject(projectId, updateDto as any);

      expect(mapperSpy).toHaveBeenCalledWith(updateDto);
      expect(projectRepo.update).toHaveBeenCalledWith(projectId, mappedData);
      expect(result).toEqual(updatedProject);
    });

    it("should propagate update errors", async () => {
      jest
        .spyOn(ProjectProposalMapper, "toUpdateData")
        .mockReturnValue({ project_title: "x" });
      projectRepo.update.mockRejectedValue(new Error("Update failed"));

      await expect(
        service.updateProject("project-1", { project_title: "x" } as any),
      ).rejects.toThrow("Update failed");
    });
  });

  describe("updateSummary", () => {
    it("should update summary and return formatted response", async () => {
      const projectId = "550e8400-e29b-41d4-a716-446655440000";
      const summaryDto = {
        project_title: "Updated Summary Title",
        proponent_name: "Updated Proponent",
        sector: "Agriculture",
        budget: "910000",
      };

      const summaryResponse = {
        id: projectId,
        project_title: "Updated Summary Title",
        proponent_name: "Updated Proponent",
        budget: "910000",
        sector: "Agriculture",
        analysis_date: null,
      };

      projectRepo.updateSummary.mockResolvedValue(summaryResponse);

      const result = await service.updateSummary(projectId, summaryDto as any);

      expect(projectRepo.updateSummary).toHaveBeenCalledWith(
        projectId,
        summaryDto,
      );
      expect(result).toEqual(summaryResponse);
    });

    it("should propagate updateSummary errors", async () => {
      projectRepo.updateSummary.mockRejectedValue(
        new Error("Summary update failed"),
      );

      await expect(
        service.updateSummary("project-1", { budget: "500000" } as any),
      ).rejects.toThrow("Summary update failed");
    });
  });
});
