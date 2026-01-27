import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { FileRepository } from "@/file-handling/repositories";
import { DocumentType } from "@/generated/prisma/enums";
import { MAX_SIZE } from "@/file-handling/constants/file-handling.constants";
/**
 * Validator for file upload prerequisites.
 * Ensures data integrity and business rules.
 */
@Injectable()
export class FileValidator {
  constructor(private fileRepo: FileRepository) {}

  /**
   * Validate that project exists
   */
  async validateProjectExists(projectId: string): Promise<void> {
    const exists = await this.fileRepo.projectExists(projectId);
    if (!exists) {
      throw new BadRequestException(`Project with ID ${projectId} not found`);
    }
  }

  /**
   * Validate that user exists
   */
  async validateUserExists(userId: string): Promise<void> {
    const exists = await this.fileRepo.userExists(userId);
    if (!exists) {
      throw new BadRequestException(`User with ID ${userId} not found`);
    }
  }

  /**
   * Validate that document type doesn't already exist for project
   */
  async validateDocumentTypeNotExists(
    projectId: string,
    documentType: DocumentType,
  ): Promise<void> {
    const existing = await this.fileRepo.findByProjectAndType(
      projectId,
      documentType,
    );

    if (existing) {
      throw new BadRequestException(
        `A ${documentType} file already exists for this project. Delete it first or use update endpoint.`,
      );
    }
  }

  /**
   * Validate file size
   */
  validateFileSize(file: Express.Multer.File) {
    if (file.size > MAX_SIZE) {
      throw new BadRequestException("File size exceeds 35MB limit");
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

  /**
   * Validate that file exists
   */
  async validateFileExists(fileId: string) {
    const file = await this.fileRepo.findById(fileId);
    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found`);
    }
    return file;
  }

  /**
   * Validate both required files exist for evaluation
   */
  async validateRequiredFilesExist(projectId: string): Promise<void> {
    const files = await this.fileRepo.findByProjectId(projectId);

    const hasProposal = files.some(
      (f) => f.document_type === "PROJECT_PROPOSAL",
    );
    const hasTNA = files.some((f) => f.document_type === "TNA");

    if (!hasProposal || !hasTNA) {
      throw new BadRequestException(
        "Both PROJECT_PROPOSAL and TNA files are required for evaluation",
      );
    }
  }
}
