import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UploadFileDto } from "./dto/upload-file.dto";
import { FileResponseDto } from "./dto/file-response.dto";
import * as fs from "fs/promises";
import * as path from "path";

@Injectable()
export class FileHandlingService {
  private readonly uploadDir = path.join(process.cwd(), "uploads");

  constructor(private prisma: PrismaService) {
    // Ensure upload directory exists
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
   * Upload a file (mocked for now - stores locally)
   * In production, this would upload to AWS S3 / Google Cloud Storage
   */
  async uploadFile(
    uploadDto: UploadFileDto,
    file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    try {
      // Verify project exists
      const projectExists = await this.prisma.project.findUnique({
        where: { id: uploadDto.project_id },
      });

      if (!projectExists) {
        throw new BadRequestException(
          `Project with ID ${uploadDto.project_id} not found`,
        );
      }

      // Verify user exists
      const userExists = await this.prisma.user.findUnique({
        where: { id: uploadDto.uploaded_by_id },
      });

      if (!userExists) {
        throw new BadRequestException(
          `User with ID ${uploadDto.uploaded_by_id} not found`,
        );
      }

      // Check if document type already exists for this project
      const existingFile = await this.prisma.project_File.findFirst({
        where: {
          project_id: uploadDto.project_id,
          document_type: uploadDto.document_type,
        },
      });

      if (existingFile) {
        throw new BadRequestException(
          `A ${uploadDto.document_type} file already exists for this project. Delete it first or use update endpoint.`,
        );
      }

      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedFilename = file.originalname.replace(
        /[^a-zA-Z0-9.-]/g,
        "_",
      );
      const uniqueFilename = `${uploadDto.project_id}_${uploadDto.document_type}_${timestamp}_${sanitizedFilename}`;
      const storagePath = path.join(this.uploadDir, uniqueFilename);

      // Save file to local storage (mock)
      await fs.writeFile(storagePath, file.buffer);

      // Save metadata to database
      const projectFile = await this.prisma.project_File.create({
        data: {
          project_id: uploadDto.project_id,
          uploaded_by_id: uploadDto.uploaded_by_id,
          file_type: uploadDto.file_type,
          document_type: uploadDto.document_type,
          filename: file.originalname,
          storage_path: storagePath,
        },
        include: {
          uploaded_by: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return new FileResponseDto(projectFile);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException("Failed to upload file");
    }
  }

  /**
   * Get all files for a project
   */
  async getProjectFiles(projectId: string): Promise<FileResponseDto[]> {
    const files = await this.prisma.project_File.findMany({
      where: { project_id: projectId },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        uploaded_at: "desc",
      },
    });

    return files.map((file) => new FileResponseDto(file));
  }

  /**
   * Get a specific file by ID
   */
  async getFileById(fileId: string): Promise<FileResponseDto> {
    const file = await this.prisma.project_File.findUnique({
      where: { id: fileId },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found`);
    }

    return new FileResponseDto(file);
  }

  /**
   * Get file by document type
   */
  async getFileByDocumentType(
    projectId: string,
    documentType: "PROJECT_PROPOSAL" | "TNA",
  ): Promise<FileResponseDto> {
    const file = await this.prisma.project_File.findFirst({
      where: {
        project_id: projectId,
        document_type: documentType,
      },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!file) {
      throw new NotFoundException(
        `${documentType} file not found for project ${projectId}`,
      );
    }

    return new FileResponseDto(file);
  }

  /**
   * Download/retrieve file content (for ML Service)
   */
  async getFileContent(fileId: string): Promise<Buffer> {
    const file = await this.getFileById(fileId);

    try {
      const content = await fs.readFile(file.storage_path);
      return content;
    } catch {
      throw new NotFoundException(
        `File content not found at path: ${file.storage_path}`,
      );
    }
  }

  /**
   * Get file path (for ML Service to read directly)
   */
  async getFilePath(fileId: string): Promise<string> {
    const file = await this.getFileById(fileId);
    return file.storage_path;
  }

  /**
   * Delete a file
   */
  async deleteFile(fileId: string): Promise<{ message: string }> {
    const file = await this.getFileById(fileId);

    try {
      // Delete from storage
      await fs.unlink(file.storage_path);

      // Delete from database
      await this.prisma.project_File.delete({
        where: { id: fileId },
      });

      return { message: `File ${fileId} successfully deleted` };
    } catch {
      throw new BadRequestException("Failed to delete file");
    }
  }

  /**
   * Replace existing file (delete old, upload new)
   */
  async replaceFile(
    projectId: string,
    documentType: "PROJECT_PROPOSAL" | "TNA",
    uploadDto: UploadFileDto,
    file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    // Find existing file
    const existingFile = await this.prisma.project_File.findFirst({
      where: {
        project_id: projectId,
        document_type: documentType,
      },
    });

    if (existingFile) {
      // Delete old file
      await this.deleteFile(existingFile.id);
    }

    // Upload new file
    return this.uploadFile(uploadDto, file);
  }

  /**
   * Get file paths for ML Service (both TNA and Project Proposal)
   */
  async getFilesForEvaluation(projectId: string): Promise<{
    projectProposalPath: string;
    tnaPath: string;
  }> {
    const files = await this.prisma.project_File.findMany({
      where: { project_id: projectId },
    });

    const proposalFile = files.find(
      (f) => f.document_type === "PROJECT_PROPOSAL",
    );
    const tnaFile = files.find((f) => f.document_type === "TNA");

    if (!proposalFile || !tnaFile) {
      throw new BadRequestException(
        "Both PROJECT_PROPOSAL and TNA files are required for evaluation",
      );
    }

    return {
      projectProposalPath: proposalFile.storage_path,
      tnaPath: tnaFile.storage_path,
    };
  }
}
