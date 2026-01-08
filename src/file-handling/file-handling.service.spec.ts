import { Test, TestingModule } from "@nestjs/testing";
import { FileHandlingService } from "./file-handling.service";
import { PrismaService } from "../prisma/prisma.service";

describe("FileHandlingService", () => {
  let service: FileHandlingService;

  beforeEach(async () => {
    const mockPrismaService = {
      file: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileHandlingService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<FileHandlingService>(FileHandlingService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
