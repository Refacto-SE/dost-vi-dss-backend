import { Injectable } from "@nestjs/common";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import { detectFileType } from "@/file-handling/utils";
import { DocumentType } from "@/generated/prisma/enums";

/**
 * Service for file upload operations.
 * Coordinates validation, storage, and database persistence.
 */
@Injectable()
export class FileUploadService {
  constructor(
    private validator: FileValidator,
    private storage: FileStorageService,
  ) {}

  /**
   * Upload a file
   */
  async uploadFile(files: {
    project_proposal: Express.Multer.File;
    tna: Express.Multer.File;
  }): Promise<FileResponseDto[]> {
    const { project_proposal, tna } = files;

    // Validate File Size
    this.validator.validateFileSize(project_proposal);
    this.validator.validateFileSize(tna);

    // Validate File Type
    this.validator.validateFileType(project_proposal);
    this.validator.validateFileType(tna);

    // Validate files are not identical
    this.validator.validateFilesNotIdentical(project_proposal, tna);

    // Generate storage details, identify file type, save files to storage and save metadata to database
    const savedFiles: string[] = [];
    try {
      const proposalFileName = this.storage.generateUniqueFilename(
        DocumentType.PROJECT_PROPOSAL,
        project_proposal.originalname,
      );

      const proposalType = detectFileType(project_proposal);

      const proposalPath = this.storage.getStoragePath(proposalFileName);

      await this.storage.saveFile(proposalPath, project_proposal.buffer);
      savedFiles.push(proposalPath);

      const tnaFilename = this.storage.generateUniqueFilename(
        DocumentType.TNA,
        tna.originalname,
      );

      const tnaFileType = detectFileType(tna);
      const tnaPath = this.storage.getStoragePath(tnaFilename);

      await this.storage.saveFile(tnaPath, tna.buffer);
      savedFiles.push(tnaPath);

      const proposalRecord: FileResponseDto = {
        document_type: DocumentType.PROJECT_PROPOSAL,
        filename: project_proposal.originalname,
        file_token: proposalFileName, // Return only the filename token, not absolute path
        uploaded_at: new Date(),
        file_type: proposalType,
      };

      const tnaRecord: FileResponseDto = {
        document_type: DocumentType.TNA,
        filename: tna.originalname,
        file_token: tnaFilename, // Return only the filename token, not absolute path
        uploaded_at: new Date(),
        file_type: tnaFileType,
      };

      return [proposalRecord, tnaRecord];
    } catch (error) {
      for (const file of savedFiles) {
        try {
          await this.storage.deleteFile(file);
        } catch {
          console.error("Failed to clean up file:", file);
        }
      }
      throw error;
    }
  }
}
