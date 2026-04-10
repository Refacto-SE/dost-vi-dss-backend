import { Test, TestingModule } from "@nestjs/testing";
import { ProjectProposalController } from "@/project-proposal/project-proposal.controller";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import {
  UpdateProjectStatusDto,
  UpdateProjectSummaryDto,
} from "@/project-proposal/dto";

describe("ProjectProposalController", () => {
  let controller: ProjectProposalController;
  let service: ProjectProposalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProjectProposalController],
      providers: [
        {
          provide: ProjectProposalService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findAllMinimal: jest.fn(),
            searchProjects: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            updateStatus: jest.fn(),
            updateSummary: jest.fn(),
            deleteProject: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ProjectProposalController>(
      ProjectProposalController,
    );
    service = module.get<ProjectProposalService>(ProjectProposalService);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("deleteProject", () => {
    it("should call service.deleteProject with correct id", async () => {
      const id = "123";

      jest.spyOn(service, "deleteProject").mockResolvedValue(undefined);

      const result = await controller.deleteProject(id);

      expect(service.deleteProject).toHaveBeenCalledWith(id);
      expect(service.deleteProject).toHaveBeenCalledTimes(1);
      expect(result).toBeUndefined();
    });
  });

  describe("updateSummary", () => {
    it("should call service.updateSummary with id and payload", async () => {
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

      jest.spyOn(service, "updateSummary").mockResolvedValue(expected);

      const result = await controller.updateSummary(id, payload);

      expect(service.updateSummary).toHaveBeenCalledWith(id, payload);
      expect(service.updateSummary).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expected);
    });

    it("should pass through empty payload to service", async () => {
      const id = "project-123";
      const payload: UpdateProjectSummaryDto = {};

      jest.spyOn(service, "updateSummary").mockResolvedValue({
        id,
        project_title: "Existing title",
        budget: "750000",
        sector: "Agriculture",
        proponent_name: "Existing Proponent",
        analysis_date: null,
      });

      await controller.updateSummary(id, payload);

      expect(service.updateSummary).toHaveBeenCalledWith(id, payload);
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
