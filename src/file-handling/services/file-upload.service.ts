import { Injectable, BadRequestException } from "@nestjs/common";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";
import { UploadFileDto } from "@/file-handling/dto/upload-file.dto";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import { PrismaService } from "@/prisma/prisma.service";

/**
 * Service for file upload operations.
 * Coordinates validation, storage, and database persistence.
 */
@Injectable()
export class FileUploadService {
  constructor(
    private prisma: PrismaService,
    private fileRepo: FileRepository,
    private validator: FileValidator,
    private storage: FileStorageService,
  ) {}

  /**
   * Upload a file
   */
  async uploadFile(
    uploadDto: UploadFileDto,
    file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    // Validate prerequisites
    await this.validator.validateProjectExists(uploadDto.project_id);
    await this.validator.validateUserExists(uploadDto.uploaded_by_id);
    await this.validator.validateNoDuplicate(
      uploadDto.project_id,
      uploadDto.document_type,
    );

    // Generate storage details
    const uniqueFilename = this.storage.generateUniqueFilename(
      uploadDto.project_id,
      uploadDto.document_type,
      file.originalname,
    );
    const storagePath = this.storage.getStoragePath(uniqueFilename);

    // Save file to storage
    try {
      await this.storage.saveFile(storagePath, file.buffer);
    } catch {
      throw new BadRequestException("Failed to save file to storage");
    }

    // Save metadata to database - if this fails, delete the file
    try {
      const projectFile = await this.fileRepo.create({
        project_id: uploadDto.project_id,
        uploaded_by_id: uploadDto.uploaded_by_id,
        file_type: uploadDto.file_type,
        document_type: uploadDto.document_type,
        filename: file.originalname,
        storage_path: storagePath,
      });

      const dto = projectFile as FileResponseDto;
      return dto;
    } catch (error) {
      // Rollback: delete the file we just saved
      try {
        await this.storage.deleteFile(storagePath);
      } catch {
        // Log but don't throw - the main error is more important
        console.error(`Failed to clean up file after DB error: ${storagePath}`);
      }
      throw error;
    }
  }

  /**
   * Replace existing file
   */
  async replaceFile(
    projectId: string,
    documentType: "PROJECT_PROPOSAL" | "TNA",
    uploadDto: UploadFileDto,
    file: Express.Multer.File,
  ): Promise<FileResponseDto> {
    // Find existing file
    const existingFile = await this.fileRepo.findByProjectAndType(
      projectId,
      documentType,
    );

    // Generate new storage details
    const uniqueFilename = this.storage.generateUniqueFilename(
      uploadDto.project_id,
      uploadDto.document_type,
      file.originalname,
    );
    const newStoragePath = this.storage.getStoragePath(uniqueFilename);

    // Save new file to storage first
    try {
      await this.storage.saveFile(newStoragePath, file.buffer);
    } catch {
      throw new BadRequestException("Failed to save new file to storage");
    }

    // Use transaction to delete old DB record and create new one atomically
    try {
      const projectFile = await this.prisma.$transaction(async (tx) => {
        // Delete old DB record if exists
        if (existingFile) {
          await tx.project_File.delete({
            where: { id: existingFile.id },
          });
        }

        // Create new DB record
        return await tx.project_File.create({
          data: {
            project_id: uploadDto.project_id,
            uploaded_by_id: uploadDto.uploaded_by_id,
            file_type: uploadDto.file_type,
            document_type: uploadDto.document_type,
            filename: file.originalname,
            storage_path: newStoragePath,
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
      });

      // Transaction succeeded - now delete old file from storage
      if (existingFile) {
        try {
          await this.storage.deleteFile(existingFile.storage_path);
        } catch {
          // Log but don't fail - old file orphaned but new file is working
          console.warn(
            `Failed to delete old file: ${existingFile.storage_path}`,
          );
        }
      }

      const dto = projectFile as FileResponseDto;
      return dto;
    } catch (error) {
      // Transaction failed - clean up new file
      try {
        await this.storage.deleteFile(newStoragePath);
      } catch {
        console.error(
          `Failed to clean up new file after DB error: ${newStoragePath}`,
        );
      }
      throw error;
    }
  }
}
