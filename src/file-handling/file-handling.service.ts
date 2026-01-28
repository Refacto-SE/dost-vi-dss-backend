import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { UploadFileDto } from "@/file-handling/dto/upload-file.dto";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import {
  FileUploadService,
  FileRetrievalService,
  FileDeletionService,
} from "@/file-handling/services";
import { DocumentType } from "@/generated/prisma/enums";

/**
 * Orchestrator for file handling operations.
 * Coordinates file upload, retrieval, and deletion.
 */
@Injectable()
export class FileHandlingService {
  constructor(
    private prisma: PrismaService,
    private fileRepo: FileRepository,
    private validator: FileValidator,
    private uploadService: FileUploadService,
    private retrievalService: FileRetrievalService,
    private deletionService: FileDeletionService,
  ) {}

  /**
   * Upload a file
   */
  async uploadFile(
    uploadDto: UploadFileDto,
    file: { project_proposal: Express.Multer.File; tna: Express.Multer.File },
  ): Promise<FileResponseDto[]> {
    return this.uploadService.uploadFile(uploadDto, file);
  }

  /**
   * Get all files for a project
   */
  async getProjectFiles(projectId: string): Promise<FileResponseDto[]> {
    const files = await this.fileRepo.findByProjectId(projectId);
    return files.map((file) => file as FileResponseDto);
  }

  /**
   * Get a specific file by ID
   */
  async getFileById(fileId: string): Promise<FileResponseDto> {
    const file = await this.validator.validateFileExists(fileId);
    const dto = file as FileResponseDto;
    return dto;
  }

  /**
   * Get file by document type
   */
  async getFileByDocumentType(
    projectId: string,
    documentType: DocumentType,
  ): Promise<FileResponseDto> {
    const file = await this.fileRepo.findByProjectAndType(
      projectId,
      documentType,
    );

    if (!file) {
      const error = new Error(
        `${documentType} file not found for project ${projectId}`,
      );
      error.name = "NotFoundException";
      throw error;
    }

    const dto = file as FileResponseDto;
    return dto;
  }

  /**
   * Download/retrieve file content (for ML Service)
   */
  async getFileContent(fileId: string): Promise<Buffer> {
    return this.retrievalService.getFileContent(fileId);
  }

  /**
   * Get file path (for ML Service to read directly)
   */
  async getFilePath(fileId: string): Promise<string> {
    return this.retrievalService.getFilePath(fileId);
  }

  /**
   * Delete a file
   */
  async deleteFile(fileId: string): Promise<{ message: string }> {
    return this.deletionService.deleteFile(fileId);
  }

  /**
   * Replace existing file (delete old, upload new)
   */
  async replaceFile(
    projectId: string,
    documentType: DocumentType,
    uploadDto: UploadFileDto,
    file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    return this.uploadService.replaceFile(
      projectId,
      documentType,
      uploadDto,
      file,
    );
  }

  /**
   * Get file paths for ML Service (both TNA and Project Proposal)
   */
  async getFilesForEvaluation(projectId: string): Promise<{
    projectProposalPath: string;
    tnaPath: string;
  }> {
    return this.retrievalService.getFilesForEvaluation(projectId);
  }
}
