import { Test, TestingModule } from "@nestjs/testing";
import { ProjectDeletetionService } from "@/project-proposal/services/project-delete.services";
import { ProjectRepository } from "@/project-proposal/repositories";

describe("ProjectDeletetionService", () => {
  let service: ProjectDeletetionService;
  let projectRepo: { delete: jest.Mock };

  beforeEach(async () => {
    projectRepo = {
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectDeletetionService,
        {
          provide: ProjectRepository,
          useValue: projectRepo,
        },
      ],
    }).compile();

    service = module.get<ProjectDeletetionService>(ProjectDeletetionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("deleteProject", () => {
    it("should delete project by id", async () => {
      projectRepo.delete.mockResolvedValue(undefined);

      await expect(service.deleteProject("project-1")).resolves.toBeUndefined();
      expect(projectRepo.delete).toHaveBeenCalledWith("project-1");
    });

    it("should propagate repository errors", async () => {
      projectRepo.delete.mockRejectedValue(new Error("Delete failed"));

      await expect(service.deleteProject("project-1")).rejects.toThrow(
        "Delete failed",
      );
    });
  });
});
