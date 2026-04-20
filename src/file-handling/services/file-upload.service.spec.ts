import { Test, TestingModule } from "@nestjs/testing";
import { DocumentType, FileType } from "@/generated/prisma/enums";
import { FileUploadService } from "@/file-handling/services/file-upload.service";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

describe("FileUploadService", () => {
  let service: FileUploadService;
  let validator: {
    validateFileSize: jest.Mock;
    validateFileType: jest.Mock;
    validateFilesNotIdentical: jest.Mock;
  };
  let storage: {
    generateUniqueFilename: jest.Mock;
    getStoragePath: jest.Mock;
    saveFile: jest.Mock;
    deleteFile: jest.Mock;
  };

  const proposalFile = {
    originalname: "proposal.pdf",
    mimetype: "application/pdf",
    size: 100,
    buffer: Buffer.from("proposal"),
  } as Express.Multer.File;

  const tnaFile = {
    originalname: "tna.docx",
    mimetype:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    size: 100,
    buffer: Buffer.from("tna"),
  } as Express.Multer.File;

  beforeEach(async () => {
    validator = {
      validateFileSize: jest.fn(),
      validateFileType: jest.fn(),
      validateFilesNotIdentical: jest.fn(),
    };

    storage = {
      generateUniqueFilename: jest.fn(),
      getStoragePath: jest.fn(),
      saveFile: jest.fn(),
      deleteFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileUploadService,
        {
          provide: FileValidator,
          useValue: validator,
        },
        {
          provide: FileStorageService,
          useValue: storage,
        },
      ],
    }).compile();

    service = module.get<FileUploadService>(FileUploadService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("uploadFile", () => {
    it("validates, stores two files, and returns metadata", async () => {
      storage.generateUniqueFilename
        .mockReturnValueOnce("PROJECT_PROPOSAL_token_proposal.pdf")
        .mockReturnValueOnce("TNA_token_tna.docx");
      storage.getStoragePath
        .mockReturnValueOnce("/uploads/PROJECT_PROPOSAL_token_proposal.pdf")
        .mockReturnValueOnce("/uploads/TNA_token_tna.docx");
      storage.saveFile.mockResolvedValue(undefined);

      const result = await service.uploadFile({
        project_proposal: proposalFile,
        tna: tnaFile,
      });

      expect(validator.validateFileSize).toHaveBeenCalledTimes(2);
      expect(validator.validateFileType).toHaveBeenCalledTimes(2);
      expect(validator.validateFilesNotIdentical).toHaveBeenCalledWith(
        proposalFile,
        tnaFile,
      );

      expect(storage.generateUniqueFilename).toHaveBeenCalledWith(
        DocumentType.PROJECT_PROPOSAL,
        proposalFile.originalname,
      );
      expect(storage.generateUniqueFilename).toHaveBeenCalledWith(
        DocumentType.TNA,
        tnaFile.originalname,
      );
      expect(storage.saveFile).toHaveBeenCalledTimes(2);

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        document_type: DocumentType.PROJECT_PROPOSAL,
        filename: proposalFile.originalname,
        file_token: "PROJECT_PROPOSAL_token_proposal.pdf",
        file_type: FileType.PDF,
      });
      expect(result[1]).toMatchObject({
        document_type: DocumentType.TNA,
        filename: tnaFile.originalname,
        file_token: "TNA_token_tna.docx",
        file_type: FileType.DOCX,
      });
    });

    it("cleans up already saved files when second save fails", async () => {
      storage.generateUniqueFilename
        .mockReturnValueOnce("PROJECT_PROPOSAL_token_proposal.pdf")
        .mockReturnValueOnce("TNA_token_tna.docx");
      storage.getStoragePath
        .mockReturnValueOnce("/uploads/PROJECT_PROPOSAL_token_proposal.pdf")
        .mockReturnValueOnce("/uploads/TNA_token_tna.docx");
      storage.saveFile
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error("disk full"));
      storage.deleteFile.mockResolvedValue(undefined);

      await expect(
        service.uploadFile({ project_proposal: proposalFile, tna: tnaFile }),
      ).rejects.toThrow("disk full");

      expect(storage.deleteFile).toHaveBeenCalledWith(
        "/uploads/PROJECT_PROPOSAL_token_proposal.pdf",
      );
    });

    it("rethrows validation errors and does not save files", async () => {
      validator.validateFileSize.mockImplementation(() => {
        throw new Error("size invalid");
      });

      await expect(
        service.uploadFile({ project_proposal: proposalFile, tna: tnaFile }),
      ).rejects.toThrow("size invalid");

      expect(storage.saveFile).not.toHaveBeenCalled();
    });
  });
});
