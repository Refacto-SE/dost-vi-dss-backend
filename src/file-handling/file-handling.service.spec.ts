import { Test, TestingModule } from "@nestjs/testing";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { PrismaService } from "@/prisma/prisma.service";
import { FileValidator } from "@/file-handling/validators";
import {
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "@/file-handling/services";
import { DocumentType, FileType } from "@/generated/prisma/enums";

const mockMulterFile = (
  fieldname: string,
  filename: string,
  size: number,
): Express.Multer.File =>
  ({
    fieldname,
    originalname: filename,
    encoding: "7bit",
    mimetype: "application/pdf",
    size,
    buffer: Buffer.from(fieldname),
    stream: null,
    destination: "",
    filename,
    path: "",
  }) as unknown as Express.Multer.File;

const mockFileInput = {
  project_proposal: mockMulterFile("project_proposal", "proposal.pdf", 123),
  tna: mockMulterFile("tna", "tna.pdf", 456),
};

const mockFileResponse = [
  {
    document_type: DocumentType.PROJECT_PROPOSAL,
    filename: "proposal.pdf",
    file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
    uploaded_at: new Date("2026-01-01T00:00:00.000Z"),
    file_type: FileType.PDF,
  },
  {
    document_type: DocumentType.TNA,
    filename: "tna.pdf",
    file_token: "TNA_1738512000000_tna.pdf",
    uploaded_at: new Date("2026-01-01T00:00:00.000Z"),
    file_type: FileType.PDF,
  },
];

const mockFileUploadService = { uploadFile: jest.fn() };
const mockFileRetrievalService = { getFileContent: jest.fn() };
const mockFileDeletionService = { deleteFile: jest.fn() };

describe("FileHandlingService", () => {
  let service: FileHandlingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileHandlingService,
        {
          provide: PrismaService,
          useValue: {
            file: {
              create: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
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
        { provide: FileUploadService, useValue: mockFileUploadService },
        { provide: FileRetrievalService, useValue: mockFileRetrievalService },
        { provide: FileDeletionService, useValue: mockFileDeletionService },
      ],
    }).compile();

    service = module.get<FileHandlingService>(FileHandlingService);
  });

  afterEach(() => jest.clearAllMocks());

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("uploadFile", () => {
    it("should delegate to FileUploadService and return result", async () => {
      mockFileUploadService.uploadFile.mockResolvedValue(mockFileResponse);

      const result = await service.uploadFile(mockFileInput);

      expect(mockFileUploadService.uploadFile).toHaveBeenCalledTimes(1);
      expect(mockFileUploadService.uploadFile).toHaveBeenCalledWith(
        mockFileInput,
      );
      expect(result).toEqual(mockFileResponse);
    });

    it("should pass the file object as-is without mutation", async () => {
      // Guards against the controller destructuring and reconstructing
      // the file object before forwarding e.g. { project_proposal, tna }
      mockFileUploadService.uploadFile.mockResolvedValue(mockFileResponse);

      await service.uploadFile(mockFileInput);

      expect(mockFileUploadService.uploadFile).toHaveBeenCalledWith(
        expect.objectContaining({
          project_proposal: expect.objectContaining({
            fieldname: "project_proposal",
          }),
          tna: expect.objectContaining({ fieldname: "tna" }),
        }),
      );
    });

    it("should return empty array when no files are stored", async () => {
      mockFileUploadService.uploadFile.mockResolvedValue([]);

      const result = await service.uploadFile(mockFileInput);

      expect(result).toEqual([]);
    });

    it("should verify response structure with all required DTO fields", async () => {
      mockFileUploadService.uploadFile.mockResolvedValue(mockFileResponse);

      const result = await service.uploadFile(mockFileInput);

      expect(result).toHaveLength(2);
      result.forEach((file) => {
        expect(file).toHaveProperty("document_type");
        expect(file).toHaveProperty("filename");
        expect(file).toHaveProperty("file_token");
        expect(file).toHaveProperty("uploaded_at");
        expect(file).toHaveProperty("file_type");
      });

      expect(result[0].document_type).toBe(DocumentType.PROJECT_PROPOSAL);
      expect(result[0].file_type).toBe(FileType.PDF);
      expect(result[1].document_type).toBe(DocumentType.TNA);
      expect(result[1].file_type).toBe(FileType.PDF);
    });

    it("should handle mixed file types (PDF and DOCX)", async () => {
      const mixedResponse = [
        {
          document_type: DocumentType.PROJECT_PROPOSAL,
          filename: "proposal.pdf",
          file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
          uploaded_at: new Date("2026-01-01T00:00:00.000Z"),
          file_type: FileType.PDF,
        },
        {
          document_type: DocumentType.TNA,
          filename: "tna.docx",
          file_token: "TNA_1738512000000_tna.docx",
          uploaded_at: new Date("2026-01-01T00:00:00.000Z"),
          file_type: FileType.DOCX,
        },
      ];
      mockFileUploadService.uploadFile.mockResolvedValue(mixedResponse);

      const result = await service.uploadFile(mockFileInput);

      expect(result[0].file_type).toBe(FileType.PDF);
      expect(result[1].file_type).toBe(FileType.DOCX);
      expect(result).toEqual(mixedResponse);
    });

    it("should propagate file size validation errors", async () => {
      mockFileUploadService.uploadFile.mockRejectedValue(
        new Error("File size exceeds 35MB limit"),
      );

      await expect(service.uploadFile(mockFileInput)).rejects.toThrow(
        "File size exceeds 35MB limit",
      );
    });

    it("should propagate file type validation errors", async () => {
      mockFileUploadService.uploadFile.mockRejectedValue(
        new Error("Only PDF and DOCX files are allowed"),
      );

      await expect(service.uploadFile(mockFileInput)).rejects.toThrow(
        "Only PDF and DOCX files are allowed",
      );
    });

    it("should propagate identical file validation error", async () => {
      mockFileUploadService.uploadFile.mockRejectedValue(
        new Error(
          "The same file cannot be uploaded for both project proposal and TNA",
        ),
      );

      await expect(service.uploadFile(mockFileInput)).rejects.toThrow(
        "The same file cannot be uploaded for both project proposal and TNA",
      );
    });

    it("should propagate errors from FileUploadService", async () => {
      mockFileUploadService.uploadFile.mockRejectedValue(
        new Error("Storage unavailable"),
      );

      await expect(service.uploadFile(mockFileInput)).rejects.toThrow(
        "Storage unavailable",
      );
    });
  });

  describe("getFileContent", () => {
    const storagePath = "/uploads/example.pdf";

    it("should delegate to FileRetrievalService and return buffer", async () => {
      const expectedBuffer = Buffer.from("file-bytes");
      mockFileRetrievalService.getFileContent.mockResolvedValue(expectedBuffer);

      const result = await service.getFileContent(storagePath);

      expect(mockFileRetrievalService.getFileContent).toHaveBeenCalledTimes(1);
      expect(mockFileRetrievalService.getFileContent).toHaveBeenCalledWith(
        storagePath,
      );
      // toBe checks reference equality — ensures the buffer is not copied or wrapped
      expect(result).toBe(expectedBuffer);
    });

    it("should return buffer of substantial size", async () => {
      const largeBuffer = Buffer.alloc(5 * 1024 * 1024); // 5MB
      mockFileRetrievalService.getFileContent.mockResolvedValue(largeBuffer);

      const result = await service.getFileContent(storagePath);

      expect(result.length).toBe(5 * 1024 * 1024);
      expect(result).toBe(largeBuffer);
    });

    it("should pass the storagePath as-is without mutation", async () => {
      const pathWithSpaces = "  /uploads/some file.pdf  ";
      mockFileRetrievalService.getFileContent.mockResolvedValue(
        Buffer.from(""),
      );

      await service.getFileContent(pathWithSpaces);

      expect(mockFileRetrievalService.getFileContent).toHaveBeenCalledWith(
        "  /uploads/some file.pdf  ",
      );
    });

    it("should propagate file not found errors", async () => {
      mockFileRetrievalService.getFileContent.mockRejectedValue(
        new Error("File not found"),
      );

      await expect(service.getFileContent(storagePath)).rejects.toThrow(
        "File not found",
      );
    });

    it("should propagate access denied errors", async () => {
      mockFileRetrievalService.getFileContent.mockRejectedValue(
        new Error("Access denied"),
      );

      await expect(service.getFileContent(storagePath)).rejects.toThrow(
        "Access denied",
      );
    });
  });

  describe("deleteFile", () => {
    const storagePath = "/uploads/example.pdf";

    it("should delegate to FileDeletionService and return message", async () => {
      const expected = { message: "File deleted successfully" };
      mockFileDeletionService.deleteFile.mockResolvedValue(expected);

      const result = await service.deleteFile(storagePath);

      expect(mockFileDeletionService.deleteFile).toHaveBeenCalledTimes(1);
      expect(mockFileDeletionService.deleteFile).toHaveBeenCalledWith(
        storagePath,
      );
      expect(result).toEqual(expected);
    });

    it("should pass the storagePath as-is without mutation", async () => {
      const pathWithSpaces = "  /uploads/some file.pdf  ";
      mockFileDeletionService.deleteFile.mockResolvedValue({
        message: "File deleted successfully",
      });

      await service.deleteFile(pathWithSpaces);

      expect(mockFileDeletionService.deleteFile).toHaveBeenCalledWith(
        "  /uploads/some file.pdf  ",
      );
    });

    it("should propagate file not found errors during deletion", async () => {
      mockFileDeletionService.deleteFile.mockRejectedValue(
        new Error("File not found in storage"),
      );

      await expect(service.deleteFile(storagePath)).rejects.toThrow(
        "File not found in storage",
      );
    });

    it("should propagate storage errors during deletion", async () => {
      mockFileDeletionService.deleteFile.mockRejectedValue(
        new Error("Storage service unavailable"),
      );

      await expect(service.deleteFile(storagePath)).rejects.toThrow(
        "Storage service unavailable",
      );
    });

    it("should verify deletion response contains success message", async () => {
      const expected = { message: "File deleted successfully" };
      mockFileDeletionService.deleteFile.mockResolvedValue(expected);

      const result = await service.deleteFile(storagePath);

      expect(result).toHaveProperty("message");
      expect(typeof result.message).toBe("string");
      expect(result.message.length).toBeGreaterThan(0);
    });
  });
});
