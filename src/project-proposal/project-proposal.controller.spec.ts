import { Test, TestingModule } from "@nestjs/testing";
import { ProjectProposalController } from "@/project-proposal/project-proposal.controller";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";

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
            findOne: jest.fn(),
            update: jest.fn(),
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
});
