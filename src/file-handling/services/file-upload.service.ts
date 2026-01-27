import { Injectable, BadRequestException } from "@nestjs/common";
import { FileRepository } from "@/file-handling/repositories";
import { FileValidator } from "@/file-handling/validators";
import { FileStorageService } from "@/file-handling/services/file-storage.service";
import { UploadFileDto } from "@/file-handling/dto/upload-file.dto";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import { PrismaService } from "@/prisma/prisma.service";
import { detectFileType } from "@/file-handling/utils";
import { DocumentType } from "@/generated/prisma/enums";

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
    files: { project_proposal: Express.Multer.File; tna: Express.Multer.File },
  ): Promise<FileResponseDto[]> {
    const { project_proposal, tna } = files;

    // Validate prerequisites
    await this.validator.validateProjectExists(uploadDto.project_id);
    await this.validator.validateUserExists(uploadDto.uploaded_by_id);
    await Promise.all([
      this.validator.validateDocumentTypeNotExists(
        uploadDto.project_id,
        "PROJECT_PROPOSAL",
      ),
      this.validator.validateDocumentTypeNotExists(uploadDto.project_id, "TNA"),
    ]);

    // Validate File Size
    this.validator.validateFileSize(project_proposal);
    this.validator.validateFileSize(tna);

    // Validate File Type
    this.validator.validateFileType(project_proposal);
    this.validator.validateFileType(tna);

    // Validate files are not identical
    this.validator.validateFilesNotIdentical(project_proposal, tna);

    // Generate storage details, identify file type, save files to storage and save metadata to database
    const savedFiles: string[] = [];
    try {
      const proposalFileName = this.storage.generateUniqueFilename(
        uploadDto.project_id,
        DocumentType.PROJECT_PROPOSAL,
        project_proposal.originalname,
      );

      const proposalType = detectFileType(project_proposal);

      const proposalPath = this.storage.getStoragePath(proposalFileName);

      await this.storage.saveFile(proposalPath, project_proposal.buffer);
      savedFiles.push(proposalPath);

      const tnaFilename = this.storage.generateUniqueFilename(
        uploadDto.project_id,
        DocumentType.TNA,
        tna.originalname,
      );

      const tnaFileType = detectFileType(tna);
      const tnaPath = this.storage.getStoragePath(tnaFilename);

      await this.storage.saveFile(tnaPath, tna.buffer);
      savedFiles.push(tnaPath);

      const [proposalRecord, tnaRecord] = await this.prisma.$transaction(
        async (tx) => {
          const proposalRec = await tx.project_File.create({
            data: {
              project_id: uploadDto.project_id,
              uploaded_by_id: uploadDto.uploaded_by_id,
              file_type: proposalType,
              document_type: DocumentType.PROJECT_PROPOSAL,
              filename: project_proposal.originalname,
              storage_path: proposalPath,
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

          const tnaRec = await tx.project_File.create({
            data: {
              project_id: uploadDto.project_id,
              uploaded_by_id: uploadDto.uploaded_by_id,
              file_type: tnaFileType,
              document_type: DocumentType.TNA,
              filename: tna.originalname,
              storage_path: tnaPath,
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

          return [proposalRec, tnaRec];
        },
      );
      return [proposalRecord, tnaRecord];
    } catch (error) {
      for (const file of savedFiles) {
        try {
          await this.storage.deleteFile(file);
        } catch {
          console.error("Failed to clean up file:", file);
        }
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
      projectId,
      documentType,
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
            project_id: projectId,
            uploaded_by_id: uploadDto.uploaded_by_id,
            file_type: detectFileType(file),
            document_type: documentType,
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
