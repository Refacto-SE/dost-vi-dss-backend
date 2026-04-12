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
import { ProjectStatus, SuccessLabel } from "@/generated/prisma/enums";
import { ExportQueryDto } from "@/project-proposal/dto";

const PROJECT_ID = "project-123";

const mockProjectRepo = {
  create: jest.fn(),
  findMany: jest.fn(),
  findManyList: jest.fn(),
  findManyMinimal: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  getStatusCounts: jest.fn(),
  exportAllProject: jest.fn(),
  exportProjectBase: jest.fn(),
  exportProjectSections: jest.fn(),
  exportRecommendations: jest.fn(),
};

const mockValidator = { validateProjectExists: jest.fn() };
const mockUpdateService = {
  updateProject: jest.fn(),
  updateSummary: jest.fn(),
};

// Raw repo shape for a list project (before service transformation)
const mockRawListProject = {
  id: PROJECT_ID,
  project_title: "Test Project",
  budget: "750000",
  sector: "Agriculture",
  status: ProjectStatus.INPROGRESS,
  updated_at: new Date("2024-06-01T00:00:00.000Z"),
  proponent: { name: "Test Proponent" },
  meta_evaluation: { overall_success_rate: 0.87 },
};

// Raw repo shape for a minimal project (before service transformation)
const mockRawMinimalProject = {
  id: PROJECT_ID,
  project_title: "Test Project",
  sector: "Agriculture",
  created_at: new Date("2024-01-01T00:00:00.000Z"),
  proponent: { name: "Test Proponent" },
  meta_evaluation: { overall_success_rate: 0.87, overall_confidence: 0.92 },
};

// Raw repo shape for export (before service transformation)
const mockRawExportProject = {
  project_title: "Export Project",
  budget: "500000",
  sector: "Health",
  status: ProjectStatus.GRADUATED,
  proponent: { name: "Export Proponent" },
  meta_evaluation: {
    overall_success_rate: 0.9,
    status_label: "High Potential",
    evaluated_at: new Date("2024-03-01T00:00:00.000Z"),
  },
};

const mockPaginationMeta = {
  page: 1,
  limit: 10,
  itemCount: 1,
  totalCount: 1,
  pageCount: 1,
  hasPreviousPage: false,
  hasNextPage: false,
};

describe("ProjectProposalService", () => {
  let service: ProjectProposalService;
  let projectRepo: jest.Mocked<ProjectRepository>;
  let validator: jest.Mocked<ProjectValidator>;
  let updateService: jest.Mocked<ProjectUpdateService>;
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
        { provide: ProjectValidator, useValue: mockValidator },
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
        { provide: ProjectUpdateService, useValue: mockUpdateService },
      ],
    }).compile();

    service = module.get<ProjectProposalService>(ProjectProposalService);
    projectRepo = module.get(ProjectRepository);
    validator = module.get(ProjectValidator);
    updateService = module.get(ProjectUpdateService);
  });

  afterEach(() => jest.clearAllMocks());

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findAll", () => {
    it("should forward pagination and filters to repo", async () => {
      const pagination = { page: 1, limit: 10 };
      const filters = {
        status: ProjectStatus.INPROGRESS,
        proponent_id: "p-1",
        search: "agri",
      };

      projectRepo.findManyList.mockResolvedValue({
        data: [mockRawListProject],
        meta: mockPaginationMeta,
      });

      await service.findAll(pagination, filters);

      expect(projectRepo.findManyList).toHaveBeenCalledWith(
        pagination,
        filters,
      );
    });

    it("should transform raw repo data into ProjectListDto shape", async () => {
      projectRepo.findManyList.mockResolvedValue({
        data: [mockRawListProject],
        meta: mockPaginationMeta,
      });

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data[0]).toEqual({
        id: PROJECT_ID,
        project_title: "Test Project",
        proponent_name: "Test Proponent",
        sector: "Agriculture",
        budget: "750000",
        overall_success_rate: 0.87,
        last_updated: mockRawListProject.updated_at,
        status: ProjectStatus.INPROGRESS,
      });
    });

    it("should pass meta through unchanged", async () => {
      projectRepo.findManyList.mockResolvedValue({
        data: [],
        meta: mockPaginationMeta,
      });

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.meta).toEqual(mockPaginationMeta);
    });

    it("should return empty data array when repo returns no projects", async () => {
      const emptyMeta = {
        ...mockPaginationMeta,
        itemCount: 0,
        totalCount: 0,
        pageCount: 0,
      };
      projectRepo.findManyList.mockResolvedValue({ data: [], meta: emptyMeta });

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(0);
    });
  });

  describe("getStatusCounts", () => {
    it("should return counts keyed by status", async () => {
      projectRepo.getStatusCounts.mockResolvedValue([
        { status: ProjectStatus.INPROGRESS, _count: { status: 3 } },
        { status: ProjectStatus.GRADUATED, _count: { status: 1 } },
      ]);

      const result = await service.getStatusCounts();

      expect(result).toEqual({
        INPROGRESS: 3,
        GRADUATED: 1,
        TERMINATED: 0,
        WITHDRAWN: 0,
      });
    });

    it("should return all zeroes when no projects exist", async () => {
      projectRepo.getStatusCounts.mockResolvedValue([]);

      const result = await service.getStatusCounts();

      expect(result).toEqual({
        INPROGRESS: 0,
        GRADUATED: 0,
        TERMINATED: 0,
        WITHDRAWN: 0,
      });
    });

    it("should default missing statuses to 0 when only some are present", async () => {
      // Repo only returns statuses that have at least one project —
      // the service must fill in the rest rather than leaving keys absent
      projectRepo.getStatusCounts.mockResolvedValue([
        { status: ProjectStatus.WITHDRAWN, _count: { status: 2 } },
      ]);

      const result = await service.getStatusCounts();

      expect(result.INPROGRESS).toBe(0);
      expect(result.GRADUATED).toBe(0);
      expect(result.TERMINATED).toBe(0);
      expect(result.WITHDRAWN).toBe(2);
    });
  });

  describe("findAllMinimal", () => {
    it("should forward filters to repo", async () => {
      const filters = { status: ProjectStatus.INPROGRESS, proponent_id: "p-1" };
      projectRepo.findManyMinimal.mockResolvedValue([mockRawMinimalProject]);

      await service.findAllMinimal(filters);

      expect(projectRepo.findManyMinimal).toHaveBeenCalledWith(filters);
    });

    it("should transform raw repo data into ProjectMinimalDto shape", async () => {
      projectRepo.findManyMinimal.mockResolvedValue([mockRawMinimalProject]);

      const result = await service.findAllMinimal();

      expect(result[0]).toEqual({
        id: PROJECT_ID,
        project_title: "Test Project",
        proponent_name: "Test Proponent",
        sector: "Agriculture",
        created_at: mockRawMinimalProject.created_at,
        overall_success_rate: 0.87,
        overall_confidence: 0.92,
      });
    });

    it("should return empty array when repo returns no projects", async () => {
      projectRepo.findManyMinimal.mockResolvedValue([]);

      const result = await service.findAllMinimal();

      expect(result).toHaveLength(0);
    });
  });

  describe("updateSummary", () => {
    it("validates existence then updates summary", async () => {
      const projectId = "project-123";
      const dto = {
        project_title: "Updated Project",
        proponent_name: "Updated Proponent",
      };
      const expected = {
        id: PROJECT_ID,
        project_title: "Updated Project",
        budget: "900000",
        sector: "Agriculture",
        proponent_name: "Updated Proponent",
        analysis_date: null,
      };

      validator.validateProjectExists.mockResolvedValue(undefined);
      updateService.updateSummary.mockResolvedValue(expected);

      const result = await service.updateSummary(PROJECT_ID, dto);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(PROJECT_ID);
      expect(updateService.updateSummary).toHaveBeenCalledWith(PROJECT_ID, dto);
      expect(result).toEqual(expected);
    });

    it("throws when project does not exist", async () => {
      const projectId = "missing-project";
      const dto = { project_title: "Updated Project" };

      jest
        .spyOn(validator, "validateProjectExists")
        .mockRejectedValue(new NotFoundException("Project not found"));

      await expect(
        service.updateSummary("nonexistent", { project_title: "X" }),
      ).rejects.toThrow(NotFoundException);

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

    it("should throw NotFoundException when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(
        service.updateStatus("nonexistent", ProjectStatus.GRADUATED),
      ).rejects.toThrow(NotFoundException);
      expect(updateService.updateProject).not.toHaveBeenCalled();
    });
  });

  describe("deleteProject", () => {
    it("should validate existence then call repo.delete", async () => {
      validator.validateProjectExists.mockResolvedValue(undefined);
      projectRepo.delete.mockResolvedValue(undefined);

      await service.deleteProject(PROJECT_ID);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(PROJECT_ID);
      expect(projectRepo.delete).toHaveBeenCalledWith(PROJECT_ID);
    });

    it("should throw NotFoundException and not call repo.delete when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(service.deleteProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );

      expect(projectRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe("exportAllProject", () => {
    it("should forward filter to repo", async () => {
      const filter: ExportQueryDto = {
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      };
      projectRepo.exportAllProject.mockResolvedValue([mockRawExportProject]);

      await service.exportAllProject(filter);

      expect(projectRepo.exportAllProject).toHaveBeenCalledWith(filter);
    });

    it("should transform raw repo data into ExportAllProjectDto shape", async () => {
      projectRepo.exportAllProject.mockResolvedValue([mockRawExportProject]);

      const result = await service.exportAllProject();

      expect(result[0]).toEqual({
        project_title: "Export Project",
        company_name: "Export Proponent",
        budget: "500000",
        sector: "Health",
        success_score: 0.9,
        status_label: "High Potential",
        evaluated_at: "2024-03-01T00:00:00.000Z",
        project_status: ProjectStatus.GRADUATED,
      });
    });

    it("should return empty array when no projects match filter", async () => {
      projectRepo.exportAllProject.mockResolvedValue([]);

      const result = await service.exportAllProject({
        startDate: "2099-01-01",
        endDate: "2099-12-31",
      });

      expect(result).toHaveLength(0);
    });

    it("should convert evaluated_at Date to ISO string", async () => {
      const evaluatedAt = new Date("2024-03-01T00:00:00.000Z");
      projectRepo.exportAllProject.mockResolvedValue([
        {
          ...mockRawExportProject,
          meta_evaluation: {
            ...mockRawExportProject.meta_evaluation,
            evaluated_at: evaluatedAt,
          },
        },
      ]);

      const result = await service.exportAllProject();

      expect(result[0].evaluated_at).toBe("2024-03-01T00:00:00.000Z");
      expect(result[0].evaluated_at).not.toBeInstanceOf(Date);
    });
  });

  describe("exportOneProject", () => {
    const mockProjectBase = {
      proponent: { name: "Export Co" },
      id: PROJECT_ID,
      project_title: "Full Export Project",
      budget: "800000",
      sector: "Education",
      status: ProjectStatus.GRADUATED,
      meta_evaluation: {
        overall_success_rate: 0.88,
        overall_confidence: 0.91,
        status_label: "Viable",
        evaluated_at: new Date("2024-05-01T00:00:00.000Z"),
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Need clearer go-to-market strategy",
          market_assessment:
            "Large addressable market with moderate competition",
        },
      },
    };

    const mockSections = [
      {
        section: { name: "Market Analysis" },
        evaluations: [{ success_label: SuccessLabel.High }],
      },
    ];

    const mockRecommendations = [
      {
        description: "Test Description",
        category: "Test Category",
        impact_level: "Test Impact",
        title: "Test Title",
        action_items: [
          {
            description: "Test Action Item Description",
          },
        ],
      },
    ];

    beforeEach(() => {
      validator.validateProjectExists.mockResolvedValue(undefined);
      projectRepo.exportProjectBase.mockResolvedValue(mockProjectBase);
      projectRepo.exportProjectSections.mockResolvedValue(mockSections);
      projectRepo.exportRecommendations.mockResolvedValue(mockRecommendations);
    });

    it("should validate existence and fetch all data in parallel", async () => {
      await service.exportOneProject(PROJECT_ID);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(PROJECT_ID);
      // All three repo calls must fire concurrently via Promise.all
      expect(projectRepo.exportProjectBase).toHaveBeenCalledWith(PROJECT_ID);
      expect(projectRepo.exportProjectSections).toHaveBeenCalledWith(
        PROJECT_ID,
      );
      expect(projectRepo.exportRecommendations).toHaveBeenCalledWith(
        PROJECT_ID,
      );
    });

    it("should transform all data into ExportOneProjectDto shape", async () => {
      const result = await service.exportOneProject(PROJECT_ID);

      expect(result).toEqual({
        project_title: "Full Export Project",
        company_name: "Export Co",
        sector: "Education",
        budget: "800000",
        project_status: ProjectStatus.GRADUATED,
        success_score: 0.88,
        confidence_score: 0.91,
        status_label: "Viable",
        evaluated_at: "2024-05-01T00:00:00.000Z",
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Need clearer go-to-market strategy",
          market_assessment:
            "Large addressable market with moderate competition",
        },
        section_factors: [
          { factor_name: "Market Analysis", success_label: SuccessLabel.High },
        ],
        recommendations: mockRecommendations,
      });
    });

    it("should flatten evaluations across multiple sections into section_factors", async () => {
      projectRepo.exportProjectSections.mockResolvedValue([
        {
          section: { name: "Technical Viability" },
          evaluations: [{ success_label: SuccessLabel.High }],
        },
        {
          section: { name: "Financial Viability" },
          evaluations: [{ success_label: SuccessLabel.Medium }],
        },
        {
          section: { name: "Market Potential" },
          evaluations: [{ success_label: SuccessLabel.High }],
        },
      ]);

      const result = await service.exportOneProject(PROJECT_ID);

      expect(result.section_factors).toEqual([
        {
          factor_name: "Technical Viability",
          success_label: SuccessLabel.High,
        },
        {
          factor_name: "Financial Viability",
          success_label: SuccessLabel.Medium,
        },
        { factor_name: "Market Potential", success_label: SuccessLabel.High },
      ]);
    });

    it("should throw NotFoundException when project has no meta_evaluation", async () => {
      projectRepo.exportProjectBase.mockResolvedValue({
        ...mockProjectBase,
        meta_evaluation: null,
      });

      await expect(service.exportOneProject(PROJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should throw NotFoundException when meta_evaluation has no analysis_summary", async () => {
      projectRepo.exportProjectBase.mockResolvedValue({
        ...mockProjectBase,
        meta_evaluation: {
          ...mockProjectBase.meta_evaluation,
          analysis_summary: null,
        },
      });

      await expect(service.exportOneProject(PROJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should throw NotFoundException when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(service.exportOneProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );

      expect(projectRepo.exportProjectBase).not.toHaveBeenCalled();
    });
  });

  describe("updateStatus", () => {
    it("should delegate to update() with status wrapped in dto", async () => {
      // updateStatus is a thin wrapper — the real test is that it calls
      // update() with { status } rather than the raw enum value directly
      const expected = { id: PROJECT_ID, status: ProjectStatus.GRADUATED };
      validator.validateProjectExists.mockResolvedValue(undefined);
      updateService.updateProject.mockResolvedValue(expected as any);

      const result = await service.updateStatus(
        PROJECT_ID,
        ProjectStatus.GRADUATED,
      );

      expect(updateService.updateProject).toHaveBeenCalledWith(PROJECT_ID, {
        status: ProjectStatus.GRADUATED,
      });
      expect(result).toEqual(expected);
    });

    it("should throw NotFoundException when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(
        service.updateStatus("nonexistent", ProjectStatus.GRADUATED),
      ).rejects.toThrow(NotFoundException);
      expect(updateService.updateProject).not.toHaveBeenCalled();
    });
  });

  describe("deleteProject", () => {
    it("should validate existence then call repo.delete", async () => {
      validator.validateProjectExists.mockResolvedValue(undefined);
      projectRepo.delete.mockResolvedValue(undefined);

      await service.deleteProject(PROJECT_ID);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(PROJECT_ID);
      expect(projectRepo.delete).toHaveBeenCalledWith(PROJECT_ID);
    });

    it("should throw NotFoundException and not call repo.delete when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(service.deleteProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );

      expect(projectRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe("exportAllProject", () => {
    it("should forward filter to repo", async () => {
      const filter: ExportQueryDto = {
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      };
      projectRepo.exportAllProject.mockResolvedValue([mockRawExportProject]);

      await service.exportAllProject(filter);

      expect(projectRepo.exportAllProject).toHaveBeenCalledWith(filter);
    });

    it("should transform raw repo data into ExportAllProjectDto shape", async () => {
      projectRepo.exportAllProject.mockResolvedValue([mockRawExportProject]);

      const result = await service.exportAllProject();

      expect(result[0]).toEqual({
        project_title: "Export Project",
        company_name: "Export Proponent",
        budget: "500000",
        sector: "Health",
        success_score: 0.9,
        status_label: "High Potential",
        evaluated_at: "2024-03-01T00:00:00.000Z",
        project_status: ProjectStatus.GRADUATED,
      });
    });

    it("should return empty array when no projects match filter", async () => {
      projectRepo.exportAllProject.mockResolvedValue([]);

      const result = await service.exportAllProject({
        startDate: "2099-01-01",
        endDate: "2099-12-31",
      });

      expect(result).toHaveLength(0);
    });

    it("should convert evaluated_at Date to ISO string", async () => {
      const evaluatedAt = new Date("2024-03-01T00:00:00.000Z");
      projectRepo.exportAllProject.mockResolvedValue([
        {
          ...mockRawExportProject,
          meta_evaluation: {
            ...mockRawExportProject.meta_evaluation,
            evaluated_at: evaluatedAt,
          },
        },
      ]);

      const result = await service.exportAllProject();

      expect(result[0].evaluated_at).toBe("2024-03-01T00:00:00.000Z");
      expect(result[0].evaluated_at).not.toBeInstanceOf(Date);
    });
  });

  describe("exportOneProject", () => {
    const mockProjectBase = {
      proponent: { name: "Export Co" },
      id: PROJECT_ID,
      project_title: "Full Export Project",
      budget: "800000",
      sector: "Education",
      status: ProjectStatus.GRADUATED,
      meta_evaluation: {
        overall_success_rate: 0.88,
        overall_confidence: 0.91,
        status_label: "Viable",
        evaluated_at: new Date("2024-05-01T00:00:00.000Z"),
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Need clearer go-to-market strategy",
          market_assessment:
            "Large addressable market with moderate competition",
        },
      },
    };

    const mockSections = [
      {
        section: { name: "Market Analysis" },
        evaluations: [{ success_label: SuccessLabel.High }],
      },
    ];

    const mockRecommendations = [
      {
        description: "Test Description",
        category: "Test Category",
        impact_level: "Test Impact",
        title: "Test Title",
        action_items: [
          {
            description: "Test Action Item Description",
          },
        ],
      },
    ];

    beforeEach(() => {
      validator.validateProjectExists.mockResolvedValue(undefined);
      projectRepo.exportProjectBase.mockResolvedValue(mockProjectBase);
      projectRepo.exportProjectSections.mockResolvedValue(mockSections);
      projectRepo.exportRecommendations.mockResolvedValue(mockRecommendations);
    });

    it("should validate existence and fetch all data in parallel", async () => {
      await service.exportOneProject(PROJECT_ID);

      expect(validator.validateProjectExists).toHaveBeenCalledWith(PROJECT_ID);
      // All three repo calls must fire concurrently via Promise.all
      expect(projectRepo.exportProjectBase).toHaveBeenCalledWith(PROJECT_ID);
      expect(projectRepo.exportProjectSections).toHaveBeenCalledWith(
        PROJECT_ID,
      );
      expect(projectRepo.exportRecommendations).toHaveBeenCalledWith(
        PROJECT_ID,
      );
    });

    it("should transform all data into ExportOneProjectDto shape", async () => {
      const result = await service.exportOneProject(PROJECT_ID);

      expect(result).toEqual({
        project_title: "Full Export Project",
        company_name: "Export Co",
        sector: "Education",
        budget: "800000",
        project_status: ProjectStatus.GRADUATED,
        success_score: 0.88,
        confidence_score: 0.91,
        status_label: "Viable",
        evaluated_at: "2024-05-01T00:00:00.000Z",
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Need clearer go-to-market strategy",
          market_assessment:
            "Large addressable market with moderate competition",
        },
        section_factors: [
          { factor_name: "Market Analysis", success_label: SuccessLabel.High },
        ],
        recommendations: mockRecommendations,
      });
    });

    it("should flatten evaluations across multiple sections into section_factors", async () => {
      projectRepo.exportProjectSections.mockResolvedValue([
        {
          section: { name: "Technical Viability" },
          evaluations: [{ success_label: SuccessLabel.High }],
        },
        {
          section: { name: "Financial Viability" },
          evaluations: [{ success_label: SuccessLabel.Medium }],
        },
        {
          section: { name: "Market Potential" },
          evaluations: [{ success_label: SuccessLabel.High }],
        },
      ]);

      const result = await service.exportOneProject(PROJECT_ID);

      expect(result.section_factors).toEqual([
        {
          factor_name: "Technical Viability",
          success_label: SuccessLabel.High,
        },
        {
          factor_name: "Financial Viability",
          success_label: SuccessLabel.Medium,
        },
        { factor_name: "Market Potential", success_label: SuccessLabel.High },
      ]);
    });

    it("should throw NotFoundException when project has no meta_evaluation", async () => {
      projectRepo.exportProjectBase.mockResolvedValue({
        ...mockProjectBase,
        meta_evaluation: null,
      });

      await expect(service.exportOneProject(PROJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should throw NotFoundException when meta_evaluation has no analysis_summary", async () => {
      projectRepo.exportProjectBase.mockResolvedValue({
        ...mockProjectBase,
        meta_evaluation: {
          ...mockProjectBase.meta_evaluation,
          analysis_summary: null,
        },
      });

      await expect(service.exportOneProject(PROJECT_ID)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should throw NotFoundException when project does not exist", async () => {
      validator.validateProjectExists.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(service.exportOneProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );

      expect(projectRepo.exportProjectBase).not.toHaveBeenCalled();
    });
  });
});
