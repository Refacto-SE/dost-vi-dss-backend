import { Injectable } from "@nestjs/common";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";

/**
 * Service for file deletion operations.
 * Handles file removal from storage and database.
 */
@Injectable()
export class FileDeletionService {
  constructor(
    private fileRepo: FileRepository,
    private validator: FileValidator,
    private storage: FileStorageService,
  ) {}

  /**
   * Delete a file
   */
  async deleteFile(fileId: string): Promise<{ message: string }> {
    const file = await this.validator.validateFileExists(fileId);

    try {
      // Delete from storage
      await this.storage.deleteFile(file.storage_path);
    } catch {
      // File might not exist on disk, log but continue
      console.warn(`Failed to delete file from storage: ${file.storage_path}`);
    }

    // Delete from database
    await this.fileRepo.delete(fileId);

    return { message: `File ${fileId} successfully deleted` };
  }
}
