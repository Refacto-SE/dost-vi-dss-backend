import { Test, TestingModule } from "@nestjs/testing";
import { ProjectProposalController } from "@/project-proposal/project-proposal.controller";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import {
  ExportQueryDto,
  ExportRange,
  GetProjectsQueryDto,
  UpdateProjectStatusDto,
  UpdateProjectSummaryDto,
} from "@/project-proposal/dto";
import { ProjectStatus } from "@/generated/prisma/enums";
import { NotFoundException } from "@nestjs/common";
import { plainToInstance } from "class-transformer";

describe("ProjectProposalController", () => {
  let controller: ProjectProposalController;
  let service: {
    create: jest.Mock;
    findAll: jest.Mock;
    findAllMinimal: jest.Mock;
    searchProjects: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    updateStatus: jest.Mock;
    updateSummary: jest.Mock;
    deleteProject: jest.Mock;
    getStatusCounts: jest.Mock;
    exportAllProject: jest.Mock;
    exportOneProject: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findAllMinimal: jest.fn(),
      searchProjects: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
      updateSummary: jest.fn(),
      deleteProject: jest.fn(),
      getStatusCounts: jest.fn(),
      exportAllProject: jest.fn(),
      exportOneProject: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProjectProposalController],
      providers: [
        {
          provide: ProjectProposalService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<ProjectProposalController>(
      ProjectProposalController,
    );
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("findAll", () => {
    it("should call service.findAll with pagination and filters for default view", async () => {
      const query = {
        status: ProjectStatus.INPROGRESS,
        proponent_id: "proponent-1",
        page: 2,
        limit: 5,
        search: "agri",
      } as GetProjectsQueryDto;

      const expected = {
        data: [{ id: "project-1", project_title: "Agri Tech" }],
        meta: {
          page: 2,
          limit: 5,
          itemCount: 1,
          totalCount: 1,
          pageCount: 1,
          hasPreviousPage: true,
          hasNextPage: false,
        },
      };

      service.findAll.mockResolvedValue(expected);

      const result = await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(
        { page: 2, limit: 5 },
        {
          status: ProjectStatus.INPROGRESS,
          proponent_id: "proponent-1",
          search: "agri",
        },
      );
      expect(service.findAllMinimal).not.toHaveBeenCalled();
      expect(result).toEqual(expected);
    });

    it("should call service.findAll with DTO default pagination when no query params are provided", async () => {
      const emptyResponse = {
        data: [],
        meta: {
          page: 1,
          limit: 5,
          itemCount: 0,
          totalCount: 0,
          pageCount: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };

      service.findAll.mockResolvedValue(emptyResponse);

      const query = plainToInstance(GetProjectsQueryDto, {});

      await controller.findAll(query);

      // Mirrors runtime behavior with ValidationPipe({ transform: true })
      // where DTO defaults are applied for missing query params.
      expect(service.findAll).toHaveBeenCalledWith(
        { page: 1, limit: 5 },
        { status: undefined, proponent_id: undefined, search: undefined },
      );
    });

    it("should call service.findAllMinimal with filters when view is minimal", async () => {
      const query = {
        view: "minimal",
        status: ProjectStatus.GRADUATED,
        proponent_id: "proponent-2",
        search: "farm",
      } as GetProjectsQueryDto;

      const expected = [
        {
          id: "project-2",
          project_title: "Minimal Project",
          proponent_name: "Coop",
        },
      ];

      service.findAllMinimal.mockResolvedValue(expected);

      const result = await controller.findAll(query);

      expect(service.findAllMinimal).toHaveBeenCalledWith({
        status: ProjectStatus.GRADUATED,
        proponent_id: "proponent-2",
        search: "farm",
      });
      expect(service.findAll).not.toHaveBeenCalled();
      expect(result).toEqual(expected);
    });

    it("should not forward page and limit to findAllMinimal", async () => {
      // pagination params are meaningless for the minimal view (latest 5 only)
      // and must never be passed through — this guards against accidental regression
      const query = {
        view: "minimal",
        page: 1,
        limit: 5,
      } as GetProjectsQueryDto;

      service.findAllMinimal.mockResolvedValue([]);

      await controller.findAll(query);

      expect(service.findAllMinimal).toHaveBeenCalledWith({
        status: undefined,
        proponent_id: undefined,
        search: undefined,
      });
      expect(service.findAllMinimal).not.toHaveBeenCalledWith(
        expect.objectContaining({ page: expect.anything() }),
      );
      expect(service.findAllMinimal).not.toHaveBeenCalledWith(
        expect.objectContaining({ limit: expect.anything() }),
      );
    });

    it("should propagate service errors for the default view", async () => {
      service.findAll.mockRejectedValue(new Error("DB connection failed"));

      await expect(
        controller.findAll({ page: 1, limit: 5 } as GetProjectsQueryDto),
      ).rejects.toThrow("DB connection failed");
    });

    it("should propagate service errors for the minimal view", async () => {
      service.findAllMinimal.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.findAll({ view: "minimal" } as GetProjectsQueryDto),
      ).rejects.toThrow("DB connection failed");
    });
  });

  describe("getStatusCounts", () => {
    it("should call service.getStatusCounts with no arguments and return result", async () => {
      const expected = {
        INPROGRESS: 2,
        GRADUATED: 1,
        TERMINATED: 0,
        WITHDRAWN: 0,
      };

      service.getStatusCounts.mockResolvedValue(expected);

      const result = await controller.getStatusCounts();

      expect(service.getStatusCounts).toHaveBeenCalledTimes(1);
      expect(service.getStatusCounts).toHaveBeenCalledWith(/* nothing */);
      expect(result).toEqual(expected);
    });

    it("should propagate service errors", async () => {
      service.getStatusCounts.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(controller.getStatusCounts()).rejects.toThrow(
        "DB connection failed",
      );
    });
  });

  describe("getExportAllProjects", () => {
    it("should call service.exportAllProject with predefined range and return result", async () => {
      const filter: ExportQueryDto = { range: ExportRange.QUARTERLY };
      const expected = [{ project_title: "Exported Project" }];

      service.exportAllProject.mockResolvedValue(expected);

      const result = await controller.getExportAllProjects(filter);

      expect(service.exportAllProject).toHaveBeenCalledTimes(1);
      expect(service.exportAllProject).toHaveBeenCalledWith(filter);
      expect(result).toEqual(expected);
    });

    it("should call service.exportAllProject with custom date range", async () => {
      const filter: ExportQueryDto = {
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      };

      service.exportAllProject.mockResolvedValue([]);

      await controller.getExportAllProjects(filter);

      expect(service.exportAllProject).toHaveBeenCalledWith(filter);
    });

    it("should call service.exportAllProject with startDate and endDate together", async () => {
      const filter: ExportQueryDto = {
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      };

      service.exportAllProject.mockResolvedValue([]);

      await controller.getExportAllProjects(filter);

      expect(service.exportAllProject).toHaveBeenCalledWith({
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      });
    });

    it("should call service.exportAllProject with empty object when no filter is provided", async () => {
      // NestJS resolves @Query() to {} when no query params are present, not undefined
      service.exportAllProject.mockResolvedValue([]);

      await controller.getExportAllProjects({} as ExportQueryDto);

      expect(service.exportAllProject).toHaveBeenCalledWith({});
    });

    it("should return empty array when no projects match the filter", async () => {
      const filter: ExportQueryDto = {
        startDate: "2099-01-01",
        endDate: "2099-12-31",
      };

      service.exportAllProject.mockResolvedValue([]);

      const result = await controller.getExportAllProjects(filter);

      expect(result).toEqual([]);
    });

    it("should propagate service errors", async () => {
      service.exportAllProject.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.getExportAllProjects({ range: ExportRange.QUARTERLY }),
      ).rejects.toThrow("DB connection failed");
    });
  });

  describe("getExportOneProject", () => {
    it("should call service.exportOneProject with correct projectId and return result", async () => {
      const projectId = "project-123";
      const expected = { project_title: "One Project Export" };

      service.exportOneProject.mockResolvedValue(expected);

      const result = await controller.getExportOneProject(projectId);

      expect(service.exportOneProject).toHaveBeenCalledTimes(1);
      expect(service.exportOneProject).toHaveBeenCalledWith(projectId);
      expect(result).toEqual(expected);
    });

    it("should pass the projectId as-is without mutation", async () => {
      // Guards against accidental transformation e.g. parseInt, trim, or wrapping
      // the id in an object before forwarding to the service
      const projectId = "  uuid-with-spaces  ";

      service.exportOneProject.mockResolvedValue({});

      await controller.getExportOneProject(projectId);

      expect(service.exportOneProject).toHaveBeenCalledWith(
        "  uuid-with-spaces  ",
      );
    });

    it("should propagate NotFoundException when project does not exist", async () => {
      service.exportOneProject.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(
        controller.getExportOneProject("nonexistent"),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate service errors", async () => {
      service.exportOneProject.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.getExportOneProject("project-123"),
      ).rejects.toThrow("DB connection failed");
    });
  });

  describe("deleteProject", () => {
    it("should call service.deleteProject with correct id", async () => {
      const id = "project-123";

      service.deleteProject.mockResolvedValue(undefined);

      await controller.deleteProject(id);

      expect(service.deleteProject).toHaveBeenCalledTimes(1);
      expect(service.deleteProject).toHaveBeenCalledWith(id);
    });

    it("should pass the id as-is without mutation", async () => {
      // Guards against accidental transformation e.g. wrapping in { id } or parsing
      const id = "  uuid-with-spaces  ";

      service.deleteProject.mockResolvedValue(undefined);

      await controller.deleteProject(id);

      expect(service.deleteProject).toHaveBeenCalledWith(
        "  uuid-with-spaces  ",
      );
    });

    it("should propagate NotFoundException when project does not exist", async () => {
      service.deleteProject.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(controller.deleteProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should propagate service errors", async () => {
      service.deleteProject.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(controller.deleteProject("project-123")).rejects.toThrow(
        "DB connection failed",
      );
    });
  });

  describe("updateSummary", () => {
    it("should call service.updateSummary with id and payload and return result", async () => {
      const id = "project-123";
      const payload: UpdateProjectSummaryDto = {
        project_title: "Updated title",
        budget: "900000",
      };
      const expected = {
        id,
        project_title: "Updated title",
        budget: "900000",
        sector: "Agriculture",
        proponent_name: "Farmers Cooperative",
        analysis_date: null,
      };

      service.updateSummary.mockResolvedValue(expected);

      const result = await controller.updateSummary(id, payload);

      expect(service.updateSummary).toHaveBeenCalledTimes(1);
      expect(service.updateSummary).toHaveBeenCalledWith(id, payload);
      expect(result).toEqual(expected);
    });

    it("should pass through empty payload to service without adding defaults", async () => {
      // Guards against the controller silently merging defaults into a partial DTO
      const id = "project-123";
      const payload: UpdateProjectSummaryDto = {};

      service.updateSummary.mockResolvedValue({
        id,
        project_title: "Existing title",
        budget: "750000",
        sector: "Agriculture",
        proponent_name: "Existing Proponent",
        analysis_date: null,
      });

      await controller.updateSummary(id, payload);

      expect(service.updateSummary).toHaveBeenCalledWith(id, {});
    });

    it("should pass id and payload as-is without mutation", async () => {
      // Guards against the controller wrapping the id e.g. { id } or merging
      // the id into the dto before forwarding both to the service
      const id = "project-123";
      const payload: UpdateProjectSummaryDto = { project_title: "Title" };

      service.updateSummary.mockResolvedValue({} as any);

      await controller.updateSummary(id, payload);

      expect(service.updateSummary).toHaveBeenCalledWith("project-123", {
        project_title: "Title",
      });
    });

    it("should propagate NotFoundException when project does not exist", async () => {
      service.updateSummary.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(
        controller.updateSummary("nonexistent", { project_title: "Title" }),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate service errors", async () => {
      service.updateSummary.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.updateSummary("project-123", { project_title: "Title" }),
      ).rejects.toThrow("DB connection failed");
    });
  });

  describe("updateStatus", () => {
    it("should call service.updateStatus with id and payload", async () => {
      const id = "project-123";
      const payload: UpdateProjectStatusDto = {
        status: "GRADUATED",
        repayment_rate: 88,
      };
      const expected = {
        id,
        status: "GRADUATED",
        repayment_rate: 88,
      };

      jest.spyOn(service, "updateStatus").mockResolvedValue(expected as any);

      const result = await controller.updateStatus(id, payload);

      expect(service.updateStatus).toHaveBeenCalledWith(id, payload);
      expect(service.updateStatus).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expected);
    });
  });
});
