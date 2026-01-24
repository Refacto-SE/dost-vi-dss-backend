import { Test, TestingModule } from "@nestjs/testing";
import { FileHandlingController } from "@/file-handling/file-handling.controller";
import { FileHandlingService } from "@/file-handling/file-handling.service";

describe("FileHandlingController", () => {
  let controller: FileHandlingController;

  beforeEach(async () => {
    const mockFileHandlingService = {
      uploadFile: jest.fn(),
      getFile: jest.fn(),
      deleteFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FileHandlingController],
      providers: [
        {
          provide: FileHandlingService,
          useValue: mockFileHandlingService,
        },
      ],
    }).compile();

    controller = module.get<FileHandlingController>(FileHandlingController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
