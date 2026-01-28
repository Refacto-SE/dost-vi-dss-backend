import { Test, TestingModule } from "@nestjs/testing";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { PrismaService } from "@/prisma/prisma.service";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import {
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "@/file-handling/services";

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
        {
          provide: FileRepository,
          useValue: {
            create: jest.fn(),
            findByProjectId: jest.fn(),
            findById: jest.fn(),
            findByProjectAndType: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: FileValidator,
          useValue: {
            validateProjectExists: jest.fn(),
            validateUserExists: jest.fn(),
            validateDocumentTypeNotExists: jest.fn(),
            validateFileExists: jest.fn(),
          },
        },
        {
          provide: FileUploadService,
          useValue: { uploadFile: jest.fn(), replaceFile: jest.fn() },
        },
        {
          provide: FileRetrievalService,
          useValue: {
            getFileContent: jest.fn(),
            getFilePath: jest.fn(),
            getFilesForEvaluation: jest.fn(),
          },
        },
        {
          provide: FileDeletionService,
          useValue: { deleteFile: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<FileHandlingService>(FileHandlingService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
