import { Test, TestingModule } from "@nestjs/testing";
import { ProjectCreationService } from "@/project-proposal/services/project-creation.service";
import { ProjectRepository } from "@/project-proposal/repositories";
import { ProjectStatus } from "@/generated/prisma/enums";

describe("ProjectCreationService", () => {
  let service: ProjectCreationService;
  let projectRepo: { create: jest.Mock };

  beforeEach(async () => {
    projectRepo = {
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectCreationService,
        {
          provide: ProjectRepository,
          useValue: projectRepo,
        },
      ],
    }).compile();

    service = module.get<ProjectCreationService>(ProjectCreationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("createProject", () => {
    it("should create and return a project", async () => {
      const dto = {
        proponent_id: "770e8400-e29b-41d4-a716-446655440002",
        project_title: "Community Aquaculture Project",
        status: ProjectStatus.INPROGRESS,
        budget: "850000",
        sector: "Agriculture",
      };

      const createdProject = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        ...dto,
        created_at: new Date(),
      };

      projectRepo.create.mockResolvedValue(createdProject);

      const result = await service.createProject(dto as any);

      expect(projectRepo.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(createdProject);
    });

    it("should propagate repository errors", async () => {
      const dto = {
        proponent_id: "770e8400-e29b-41d4-a716-446655440002",
        project_title: "Community Aquaculture Project",
        status: ProjectStatus.INPROGRESS,
        budget: "850000",
        sector: "Agriculture",
      };

      projectRepo.create.mockRejectedValue(new Error("DB create failed"));

      await expect(service.createProject(dto as any)).rejects.toThrow(
        "DB create failed",
      );
    });
  });
});
