import { Injectable } from "@nestjs/common";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import {
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "@/file-handling/services";

/**
 * Orchestrator for file handling operations.
 * Coordinates file upload, retrieval, and deletion.
 */
@Injectable()
export class FileHandlingService {
  constructor(
    private uploadService: FileUploadService,
    private retrievalService: FileRetrievalService,
    private deletionService: FileDeletionService,
  ) {}

  /**
   * Upload a file
   */
  async uploadFile(file: {
    project_proposal: Express.Multer.File;
    tna: Express.Multer.File;
  }): Promise<FileResponseDto[]> {
    return this.uploadService.uploadFile(file);
  }

  /**
   * Retrieve file content (for ML Service)
   */
  async getFileContent(storagePath: string): Promise<Buffer> {
    return this.retrievalService.getFileContent(storagePath);
  }

  /**
   * Delete a file
   */
  async deleteFile(storagePath: string): Promise<{ message: string }> {
    return this.deletionService.deleteFile(storagePath);
  }
}
