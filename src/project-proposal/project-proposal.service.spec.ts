import { Test, TestingModule } from "@nestjs/testing";
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
  ProjectRepository,
  ProjectSectionRepository,
} from "@/project-proposal/repositories";
import { TrainingDataRepository } from "@/evaluation/repositories";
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
  let projectRepo: { update: jest.Mock };
  let trainingDataRepo: {
    findByProjectId: jest.Mock;
    updateOutcomeSnapshot: jest.Mock;
  };

  beforeEach(async () => {
    projectRepo = {
      update: jest.fn(),
    };
    trainingDataRepo = {
      findByProjectId: jest.fn(),
      updateOutcomeSnapshot: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectProposalService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((callback) => callback({})),
          },
        },
        {
          provide: ProjectRepository,
          useValue: {
            create: jest.fn(),
            findMany: jest.fn(),
            findById: jest.fn(),
            update: projectRepo.update,
            delete: jest.fn(),
          },
        },
        {
          provide: TrainingDataRepository,
          useValue: trainingDataRepo,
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
          useValue: { createProject: jest.fn() },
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
    it("validates existence then updates summary", async () => {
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

    it("throws when project does not exist", async () => {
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
    it("requires repayment_rate for terminal status", async () => {
      await expect(
        service.updateStatus("project-123", {
          status: ProjectStatus.GRADUATED,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it("allows legacy projects without training data to update status", async () => {
      const expected = {
        id: "project-123",
        status: ProjectStatus.GRADUATED,
        repayment_rate: 91.5,
      };

      trainingDataRepo.findByProjectId.mockResolvedValue(null);
      projectRepo.update.mockResolvedValue(expected);

      const result = await service.updateStatus("project-123", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 91.5,
      });

      expect(projectRepo.update).toHaveBeenCalledWith(
        "project-123",
        {
          status: ProjectStatus.GRADUATED,
          repayment_rate: 91.5,
        },
        {},
      );
      expect(trainingDataRepo.updateOutcomeSnapshot).not.toHaveBeenCalled();
      expect(result).toEqual(expected);
    });

    it("updates both the project and training-data outcome snapshot when training data exists", async () => {
      const expected = {
        id: "project-123",
        status: ProjectStatus.GRADUATED,
        repayment_rate: 91.5,
      };

      trainingDataRepo.findByProjectId.mockResolvedValue({
        project_id: "project-123",
      });
      projectRepo.update.mockResolvedValue(expected);
      trainingDataRepo.updateOutcomeSnapshot.mockResolvedValue({});

      const result = await service.updateStatus("project-123", {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 91.5,
      });

      expect(projectRepo.update).toHaveBeenCalledWith(
        "project-123",
        {
          status: ProjectStatus.GRADUATED,
          repayment_rate: 91.5,
        },
        {},
      );
      expect(trainingDataRepo.updateOutcomeSnapshot).toHaveBeenCalledWith(
        "project-123",
        {
          project_status_snapshot: ProjectStatus.GRADUATED,
          repayment_rate_snapshot: 91.5,
        },
        {},
      );
      expect(result).toEqual(expected);
    });

    it("allows INPROGRESS updates without existing training data and clears repayment_rate", async () => {
      const expected = {
        id: "project-123",
        status: ProjectStatus.INPROGRESS,
        repayment_rate: null,
      };

      trainingDataRepo.findByProjectId.mockResolvedValue(null);
      projectRepo.update.mockResolvedValue(expected);

      const result = await service.updateStatus("project-123", {
        status: ProjectStatus.INPROGRESS,
        repayment_rate: 77,
      });

      expect(projectRepo.update).toHaveBeenCalledWith(
        "project-123",
        {
          status: ProjectStatus.INPROGRESS,
          repayment_rate: null,
        },
        {},
      );
      expect(trainingDataRepo.updateOutcomeSnapshot).not.toHaveBeenCalled();
      expect(result).toEqual(expected);
    });
  });
});
