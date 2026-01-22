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
            remove: jest.fn(),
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
});
