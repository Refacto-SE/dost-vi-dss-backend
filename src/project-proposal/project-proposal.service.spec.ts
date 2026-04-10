import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
  ProjectRepository,
  ProjectSectionRepository,
} from "@/project-proposal/repositories";
import { ProjectValidator } from "@/project-proposal/validators";
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
} from "@/project-proposal/services";

describe("ProjectProposalService", () => {
  let service: ProjectProposalService;
  let validator: ProjectValidator;
  let updateService: ProjectUpdateService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectProposalService,
        {
          provide: PrismaService,
          useValue: {
            project: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            proponent: {
              create: jest.fn(),
              findUnique: jest.fn(),
            },
            project_Section: {
              createMany: jest.fn(),
            },
            section: {
              findMany: jest.fn(),
            },
            project_File: {
              create: jest.fn(),
            },
            $transaction: jest.fn((callback) =>
              callback({
                proponent: {
                  create: jest
                    .fn()
                    .mockResolvedValue({ id: "test-proponent-id" }),
                },
                project: {
                  create: jest.fn().mockResolvedValue({
                    id: "test-project-id",
                    proponent: {},
                  }),
                },
              }),
            ),
          },
        },
        {
          provide: ProjectRepository,
          useValue: {
            create: jest.fn(),
            findMany: jest.fn(),
            findById: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: ProjectSectionRepository,
          useValue: { createMany: jest.fn() },
        },
        {
          provide: ProjectValidator,
          useValue: { validateProjectExists: jest.fn() },
        },
        {
          provide: ProjectCreationService,
          useValue: { createPlaceholderProject: jest.fn() },
        },
        {
          provide: ProponentManagementService,
          useValue: {
            createPlaceholderProponent: jest.fn(),
            findOrCreateProponent: jest.fn(),
          },
        },
        {
          provide: ProjectUpdateService,
          useValue: { updateProject: jest.fn(), updateSummary: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<ProjectProposalService>(ProjectProposalService);
    validator = module.get<ProjectValidator>(ProjectValidator);
    updateService = module.get<ProjectUpdateService>(ProjectUpdateService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("updateSummary", () => {
    it("should validate existence then update summary", async () => {
      const projectId = "project-123";
      const dto = {
        project_title: "Updated Project",
        proponent_name: "Updated Proponent",
      };
      const expected = {
        id: projectId,
        project_title: "Updated Project",
        budget: "900000",
        sector: "Agriculture",
        proponent_name: "Updated Proponent",
        analysis_date: null,
      };

      jest.spyOn(validator, "validateProjectExists").mockResolvedValue();
      jest.spyOn(updateService, "updateSummary").mockResolvedValue(expected);

      const result = await service.updateSummary(projectId, dto);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(projectId);
      expect(updateService.updateSummary).toHaveBeenCalledWith(projectId, dto);
      expect(result).toEqual(expected);
    });

    it("should throw when project does not exist", async () => {
      const projectId = "missing-project";
      const dto = { project_title: "Updated Project" };

      jest
        .spyOn(validator, "validateProjectExists")
        .mockRejectedValue(new NotFoundException("Project not found"));

      await expect(service.updateSummary(projectId, dto)).rejects.toThrow(
        NotFoundException,
      );
      expect(updateService.updateSummary).not.toHaveBeenCalled();
    });
  });

  describe("updateStatus", () => {
    it("should require repayment_rate for terminal status", async () => {
      await expect(
        service.updateStatus("project-123", {
          status: ProjectStatus.GRADUATED,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(updateService.updateProject).not.toHaveBeenCalled();
    });

    it("should set repayment_rate to null for INPROGRESS", async () => {
      const expected = {
        id: "project-123",
        status: ProjectStatus.INPROGRESS,
        repayment_rate: null,
      };

      jest.spyOn(validator, "validateProjectExists").mockResolvedValue();
      jest
        .spyOn(updateService, "updateProject")
        .mockResolvedValue(expected as any);

      const result = await service.updateStatus("project-123", {
        status: ProjectStatus.INPROGRESS,
        repayment_rate: 77,
      });

      expect(updateService.updateProject).toHaveBeenCalledWith("project-123", {
        status: ProjectStatus.INPROGRESS,
        repayment_rate: null,
      });
      expect(result).toEqual(expected);
    });
  });
});
