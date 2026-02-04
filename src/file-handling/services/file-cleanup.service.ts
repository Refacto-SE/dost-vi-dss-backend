import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import * as fs from "fs";
import * as path from "path";

/**
 * Service responsible for cleaning up orphaned files.
 * Runs scheduled job to delete files older than 24 hours.
 *
 * Use case: Files uploaded but never evaluated (user abandoned, frontend crashed, etc.)
 */
@Injectable()
export class FileCleanupService {
  private readonly logger = new Logger(FileCleanupService.name);
  private readonly uploadDir = path.join(process.cwd(), "uploads");
  private readonly MAX_FILE_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Cleanup orphaned files older than 24 hours.
   * Runs every hour.
   */
  @Cron(CronExpression.EVERY_HOUR)
  cleanupOrphanedFiles() {
    this.logger.log("Starting cleanup of orphaned files");

    try {
      // Check if uploads directory exists
      if (!fs.existsSync(this.uploadDir)) {
        this.logger.warn(`Upload directory does not exist: ${this.uploadDir}`);
        return;
      }

      const files = fs.readdirSync(this.uploadDir);
      const now = Date.now();
      let deletedCount = 0;
      let errorCount = 0;

      for (const file of files) {
        try {
          const filePath = path.join(this.uploadDir, file);
          const stats = fs.statSync(filePath);

          // Skip directories
          if (stats.isDirectory()) {
            continue;
          }

          const fileAge = now - stats.mtimeMs;

          if (fileAge > this.MAX_FILE_AGE_MS) {
            fs.unlinkSync(filePath);
            deletedCount++;
            this.logger.log(
              `Deleted orphaned file: ${file} (age: ${Math.round(fileAge / 1000 / 60)} minutes)`,
            );
          }
        } catch (error) {
          errorCount++;
          this.logger.error(
            `Failed to process file ${file}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      this.logger.log(
        `Cleanup complete. Deleted: ${deletedCount}, Errors: ${errorCount}, Total files checked: ${files.length}`,
      );
    } catch (error) {
      this.logger.error(
        `Cleanup job failed: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Manual cleanup trigger (for testing or manual intervention)
   */
  triggerManualCleanup(): {
    deleted: number;
    errors: number;
    message: string;
  } {
    this.logger.log("Manual cleanup triggered");

    if (!fs.existsSync(this.uploadDir)) {
      return {
        deleted: 0,
        errors: 0,
        message: "Upload directory does not exist",
      };
    }

    const files = fs.readdirSync(this.uploadDir);
    const now = Date.now();
    let deletedCount = 0;
    let errorCount = 0;

    for (const file of files) {
      try {
        const filePath = path.join(this.uploadDir, file);
        const stats = fs.statSync(filePath);

        if (stats.isDirectory()) {
          continue;
        }

        const fileAge = now - stats.mtimeMs;

        if (fileAge > this.MAX_FILE_AGE_MS) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      } catch {
        errorCount++;
        this.logger.error(`Failed to delete file ${file}`);
      }
    }

    return {
      deleted: deletedCount,
      errors: errorCount,
      message: `Cleaned up ${deletedCount} orphaned file(s)`,
    };
  }
}
