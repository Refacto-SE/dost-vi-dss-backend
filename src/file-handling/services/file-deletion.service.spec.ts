import { Test, TestingModule } from "@nestjs/testing";
import { FileDeletionService } from "@/file-handling/services/file-deletion.service";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

describe("FileDeletionService", () => {
  let service: FileDeletionService;
  let storage: {
    validateAndResolvePath: jest.Mock;
    deleteFile: jest.Mock;
  };

  beforeEach(async () => {
    storage = {
      validateAndResolvePath: jest.fn(),
      deleteFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileDeletionService,
        {
          provide: FileStorageService,
          useValue: storage,
        },
      ],
    }).compile();

    service = module.get<FileDeletionService>(FileDeletionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("deleteFile", () => {
    it("deletes file when token resolves to valid path", async () => {
      storage.validateAndResolvePath.mockReturnValue("/uploads/token.pdf");
      storage.deleteFile.mockResolvedValue(undefined);

      const result = await service.deleteFile("token.pdf");

      expect(storage.validateAndResolvePath).toHaveBeenCalledWith("token.pdf");
      expect(storage.deleteFile).toHaveBeenCalledWith("/uploads/token.pdf");
      expect(result).toEqual({
        message: "File token.pdf successfully deleted",
      });
    });

    it("still returns success message when deletion throws", async () => {
      storage.validateAndResolvePath.mockReturnValue("/uploads/token.pdf");
      storage.deleteFile.mockRejectedValue(new Error("unlink failed"));

      const result = await service.deleteFile("token.pdf");

      expect(result).toEqual({
        message: "File token.pdf successfully deleted",
      });
    });
  });
});
