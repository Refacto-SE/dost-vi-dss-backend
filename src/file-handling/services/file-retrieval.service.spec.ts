import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { FileRetrievalService } from "@/file-handling/services/file-retrieval.service";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

describe("FileRetrievalService", () => {
  let service: FileRetrievalService;
  let storage: {
    validateAndResolvePath: jest.Mock;
    readFile: jest.Mock;
  };

  beforeEach(async () => {
    storage = {
      validateAndResolvePath: jest.fn(),
      readFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileRetrievalService,
        {
          provide: FileStorageService,
          useValue: storage,
        },
      ],
    }).compile();

    service = module.get<FileRetrievalService>(FileRetrievalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("getFileContent", () => {
    it("returns file buffer for valid token", async () => {
      const fileBuffer = Buffer.from("pdf-data");
      storage.validateAndResolvePath.mockReturnValue("/uploads/token.pdf");
      storage.readFile.mockResolvedValue(fileBuffer);

      const result = await service.getFileContent("token.pdf");

      expect(storage.validateAndResolvePath).toHaveBeenCalledWith("token.pdf");
      expect(storage.readFile).toHaveBeenCalledWith("/uploads/token.pdf");
      expect(result).toEqual(fileBuffer);
    });

    it("throws NotFoundException when token validation fails", async () => {
      storage.validateAndResolvePath.mockImplementation(() => {
        throw new Error("invalid token");
      });

      await expect(service.getFileContent("bad-token")).rejects.toThrow(
        new NotFoundException("File not found or invalid token: bad-token"),
      );
    });

    it("throws NotFoundException when read fails", async () => {
      storage.validateAndResolvePath.mockReturnValue("/uploads/missing.pdf");
      storage.readFile.mockRejectedValue(new Error("ENOENT"));

      await expect(service.getFileContent("missing.pdf")).rejects.toThrow(
        new NotFoundException("File not found or invalid token: missing.pdf"),
      );
    });
  });
});
