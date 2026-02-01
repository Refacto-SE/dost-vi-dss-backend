import { Injectable, NotFoundException } from "@nestjs/common";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

/**
 * Service for file retrieval operations.
 * Handles file content and path retrieval.
 */
@Injectable()
export class FileRetrievalService {
  constructor(private storage: FileStorageService) {}

  /**
   * Get file content as Buffer (for ML Service)
   */
  async getFileContent(storagePath: string): Promise<Buffer> {
    try {
      return await this.storage.readFile(storagePath);
    } catch {
      throw new NotFoundException(
        `File content not found at path: ${storagePath}`,
      );
    }
  }
}
