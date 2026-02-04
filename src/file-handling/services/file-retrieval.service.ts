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
   * @param fileToken - Opaque file token (filename only, no paths)
   */
  async getFileContent(fileToken: string): Promise<Buffer> {
    try {
      // Validate token and resolve to safe path within uploads directory
      const safePath = this.storage.validateAndResolvePath(fileToken);
      return await this.storage.readFile(safePath);
    } catch {
      throw new NotFoundException(
        `File not found or invalid token: ${fileToken}`,
      );
    }
  }
}
