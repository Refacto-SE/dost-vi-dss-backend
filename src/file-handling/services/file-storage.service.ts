import { Injectable } from "@nestjs/common";
import * as fs from "fs/promises";
import * as path from "path";

/**
 * Service for file system operations.
 * Handles file storage and retrieval on local disk.
 */
@Injectable()
export class FileStorageService {
  private readonly uploadDir = path.join(process.cwd(), "uploads");

  constructor() {
    this.initializeUploadDir().catch((err) => {
      console.error("Failed to initialize upload directory:", err);
    });
  }

  private async initializeUploadDir() {
    try {
      await fs.access(this.uploadDir);
    } catch {
      await fs.mkdir(this.uploadDir, { recursive: true });
    }
  }

  /**
   * Generate unique filename for storage
   */
  generateUniqueFilename(
    projectId: string,
    documentType: string,
    originalFilename: string,
  ): string {
    const timestamp = Date.now();
    const sanitizedFilename = originalFilename.replace(/[^a-zA-Z0-9.-]/g, "_");
    return `${projectId}_${documentType}_${timestamp}_${sanitizedFilename}`;
  }

  /**
   * Get full storage path for a filename
   */
  getStoragePath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  /**
   * Save file to disk
   */
  async saveFile(storagePath: string, buffer: Buffer): Promise<void> {
    await fs.writeFile(storagePath, buffer);
  }

  /**
   * Read file from disk
   */
  async readFile(storagePath: string): Promise<Buffer> {
    return fs.readFile(storagePath);
  }

  /**
   * Delete file from disk
   */
  async deleteFile(storagePath: string): Promise<void> {
    await fs.unlink(storagePath);
  }
}
