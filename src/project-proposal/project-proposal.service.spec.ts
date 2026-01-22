import { Test, TestingModule } from "@nestjs/testing";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { PrismaService } from "@/prisma/prisma.service";
import {
  ProjectRepository,
  ProjectSectionRepository,
  ProjectFileRepository,
} from "@/project-proposal/repositories";
import { ProjectValidator } from "@/project-proposal/validators";
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
  ProjectFileValidationService,
} from "@/project-proposal/services";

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
          provide: ProjectFileRepository,
          useValue: { findByProjectIdAndType: jest.fn() },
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
          useValue: { updateProject: jest.fn() },
        },
        {
          provide: ProjectFileValidationService,
          useValue: { hasRequiredFiles: jest.fn() },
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
