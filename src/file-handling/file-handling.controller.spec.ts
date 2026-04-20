import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException } from "@nestjs/common";
import { FileHandlingController } from "@/file-handling/file-handling.controller";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { DocumentType, FileType } from "@/generated/prisma/enums";

const mockMulterFile = (
  fieldname: string,
  filename: string,
): Express.Multer.File =>
  ({
    fieldname,
    originalname: filename,
    encoding: "7bit",
    mimetype: "application/pdf",
    size: 1024,
    buffer: Buffer.from(fieldname),
  }) as Express.Multer.File;

const proposalFile = mockMulterFile("project_proposal", "proposal.pdf");
const tnaFile = mockMulterFile("tna", "tna.pdf");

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

const mockFileHandlingService = { uploadFile: jest.fn() };

describe("FileHandlingController", () => {
  let controller: FileHandlingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FileHandlingController],
      providers: [
        { provide: FileHandlingService, useValue: mockFileHandlingService },
      ],
    }).compile();

    controller = module.get<FileHandlingController>(FileHandlingController);
  });

  afterEach(() => jest.clearAllMocks());

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("uploadFile", () => {
    it("should unwrap first file from each array and delegate to service", async () => {
      mockFileHandlingService.uploadFile.mockResolvedValue(mockFileResponse);

      const result = await controller.uploadFile({
        project_proposal: [proposalFile],
        tna: [tnaFile],
      });

      // Verifies [0] unwrapping — service receives File, not File[]
      expect(mockFileHandlingService.uploadFile).toHaveBeenCalledTimes(1);
      expect(mockFileHandlingService.uploadFile).toHaveBeenCalledWith({
        project_proposal: proposalFile,
        tna: tnaFile,
      });
      expect(result).toEqual(mockFileResponse);
    });

    it("should use only the first file when multiple files are provided per field", async () => {
      // NestJS maxCount: 1 enforces this at the interceptor level,
      // but the controller's [0] unwrap must still behave correctly
      const secondProposal = mockMulterFile(
        "project_proposal",
        "proposal-v2.pdf",
      );
      mockFileHandlingService.uploadFile.mockResolvedValue(mockFileResponse);

      const result = await controller.uploadFile({
        project_proposal: [proposalFile, secondProposal],
        tna: [tnaFile],
      });

      expect(mockFileHandlingService.uploadFile).toHaveBeenCalledWith({
        project_proposal: proposalFile, // first file only
        tna: tnaFile,
      });
      expect(result).toEqual(mockFileResponse);
    });

    it("should throw BadRequestException when project_proposal array is empty", async () => {
      await expect(
        controller.uploadFile({ project_proposal: [], tna: [tnaFile] }),
      ).rejects.toThrow(
        new BadRequestException("Both TNA and Proposal files are required"),
      );

      expect(mockFileHandlingService.uploadFile).not.toHaveBeenCalled();
    });

    it("should throw BadRequestException when tna array is empty", async () => {
      await expect(
        controller.uploadFile({ project_proposal: [proposalFile], tna: [] }),
      ).rejects.toThrow(
        new BadRequestException("Both TNA and Proposal files are required"),
      );

      expect(mockFileHandlingService.uploadFile).not.toHaveBeenCalled();
    });

    it("should throw BadRequestException when project_proposal key is undefined", async () => {
      // Guards the optional chaining: files.project_proposal?.[0]
      // NestJS may omit the key entirely if the field was not sent
      await expect(
        controller.uploadFile({
          project_proposal: undefined as any,
          tna: [tnaFile],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockFileHandlingService.uploadFile).not.toHaveBeenCalled();
    });

    it("should throw BadRequestException when tna key is undefined", async () => {
      // Guards the optional chaining: files.tna?.[0]
      await expect(
        controller.uploadFile({
          project_proposal: [proposalFile],
          tna: undefined as any,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(mockFileHandlingService.uploadFile).not.toHaveBeenCalled();
    });

    it("should throw BadRequestException when both files are missing", async () => {
      await expect(
        controller.uploadFile({ project_proposal: [], tna: [] }),
      ).rejects.toThrow(BadRequestException);

      expect(mockFileHandlingService.uploadFile).not.toHaveBeenCalled();
    });

    it("should propagate service errors", async () => {
      mockFileHandlingService.uploadFile.mockRejectedValue(
        new Error("Storage unavailable"),
      );

      await expect(
        controller.uploadFile({
          project_proposal: [proposalFile],
          tna: [tnaFile],
        }),
      ).rejects.toThrow("Storage unavailable");
    });

    it("should return response with valid DTO structure", async () => {
      mockFileHandlingService.uploadFile.mockResolvedValue(mockFileResponse);

      const result = await controller.uploadFile({
        project_proposal: [proposalFile],
        tna: [tnaFile],
      });

      expect(result).toHaveLength(2);
      result.forEach((file) => {
        expect(file).toHaveProperty("document_type");
        expect(file).toHaveProperty("filename");
        expect(file).toHaveProperty("file_token");
        expect(file).toHaveProperty("uploaded_at");
        expect(file).toHaveProperty("file_type");
      });

      // Verify correct document types
      expect(result[0].document_type).toBe(DocumentType.PROJECT_PROPOSAL);
      expect(result[1].document_type).toBe(DocumentType.TNA);

      // Verify file types are FileType enum values
      expect([FileType.PDF, FileType.DOCX]).toContain(result[0].file_type);
      expect([FileType.PDF, FileType.DOCX]).toContain(result[1].file_type);
    });

    it("should handle service returning empty array gracefully", async () => {
      mockFileHandlingService.uploadFile.mockResolvedValue([]);

      const result = await controller.uploadFile({
        project_proposal: [proposalFile],
        tna: [tnaFile],
      });

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });
});
