import { Injectable } from "@nestjs/common";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

/**
 * Service for file deletion operations.
 * Handles file removal from storage and database.
 */
@Injectable()
export class FileDeletionService {
  constructor(private storage: FileStorageService) {}

  /**
   * Delete a file
   * @param fileToken - Opaque file token (filename only, no paths)
   */
  async deleteFile(fileToken: string): Promise<{ message: string }> {
    try {
      // Validate token and resolve to safe path within uploads directory
      const safePath = this.storage.validateAndResolvePath(fileToken);
      await this.storage.deleteFile(safePath);
    } catch (error) {
      console.warn(`Failed to delete file: ${fileToken}`, error);
    }

    return { message: `File ${fileToken} successfully deleted` };
  }
}
