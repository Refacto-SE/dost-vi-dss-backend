import { Test, TestingModule } from "@nestjs/testing";
import { ProjectProposalService } from "./project-proposal.service";
import { PrismaService } from "../prisma/prisma.service";

describe("ProjectProposalService", () => {
  let service: ProjectProposalService;
  let prismaService: PrismaService;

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
          },
        },
      ],
    }).compile();

    service = module.get<ProjectProposalService>(ProjectProposalService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
