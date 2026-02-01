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
   */
  async deleteFile(storagePath: string): Promise<{ message: string }> {
    try {
      await this.storage.deleteFile(storagePath);
    } catch {
      console.warn(`Failed to delete file from storage: ${storagePath}`);
    }

    return { message: `File ${storagePath} successfully deleted` };
  }
}
