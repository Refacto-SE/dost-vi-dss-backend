import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

/**
 * Service for file retrieval operations.
 * Handles file content and path retrieval.
 */
@Injectable()
export class FileRetrievalService {
  constructor(
    private fileRepo: FileRepository,
    private validator: FileValidator,
    private storage: FileStorageService,
  ) {}

  /**
   * Get file content as Buffer (for ML Service)
   */
  async getFileContent(fileId: string): Promise<Buffer> {
    const file = await this.validator.validateFileExists(fileId);

    try {
      return await this.storage.readFile(file.storage_path);
    } catch {
      throw new NotFoundException(
        `File content not found at path: ${file.storage_path}`,
      );
    }
  }

  /**
   * Get file path (for ML Service to read directly)
   */
  async getFilePath(fileId: string): Promise<string> {
    const file = await this.validator.validateFileExists(fileId);
    return file.storage_path;
  }

  /**
   * Get file paths for evaluation (both TNA and Project Proposal)
   */
  async getFilesForEvaluation(projectId: string): Promise<{
    projectProposalPath: string;
    tnaPath: string;
  }> {
    await this.validator.validateRequiredFilesExist(projectId);

    const files = await this.fileRepo.findByProjectId(projectId);

    const proposalFile = files.find(
      (f) => f.document_type === "PROJECT_PROPOSAL",
    );
    const tnaFile = files.find((f) => f.document_type === "TNA");

    // This should never happen after validation, but TypeScript needs this
    if (!proposalFile || !tnaFile) {
      throw new BadRequestException("Required files not found");
    }

    return {
      projectProposalPath: proposalFile.storage_path,
      tnaPath: tnaFile.storage_path,
    };
  }
}
