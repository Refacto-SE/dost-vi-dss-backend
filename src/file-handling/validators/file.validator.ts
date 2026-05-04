import { Injectable, BadRequestException } from "@nestjs/common";
import { MAX_SIZE } from "@/file-handling/constants";
/**
 * Validator for file upload prerequisites.
 * Ensures data integrity and business rules.
 */
@Injectable()
export class FileValidator {
  constructor() {}

  /**
   * Validate file size
   */
  validateFileSize(file: Express.Multer.File) {
    if (file.size > MAX_SIZE) {
      throw new BadRequestException("File size exceeds 100MB limit");
    }
  }

  /**
   * Validate file type (DOCX/PDF)
   */
  validateFileType(file: Express.Multer.File) {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException("Only PDF and DOCX files are allowed");
    }
  }

  /**
   * Validate that files uploaded for proposal and TNA are not identical
   */
  validateFilesNotIdentical(
    proposal: Express.Multer.File,
    tna: Express.Multer.File,
  ): void {
    if (proposal.buffer.equals(tna.buffer)) {
      throw new BadRequestException(
        "The same file cannot be uploaded for both project proposal and TNA",
      );
    }
  }
}
