import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { FileHandlingService } from "./file-handling.service";
import { UploadFileDto } from "./dto/upload-file.dto";
import { FileType } from "src/generated/prisma/enums";
import { Roles } from "../auth/decorator/roles.decorator";

@Controller({ path: "projects/:projectId/files", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class FileHandlingController {
  constructor(private readonly fileHandlingService: FileHandlingService) {}

  /**
   * POST /projects/:projectId/files
   * Upload a file (TNA or Project Proposal)
   */
  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(
    @Param("projectId") projectId: string,
    @Body("uploaded_by_id") uploaded_by_id: string,
    @Body("document_type") document_type: "PROJECT_PROPOSAL" | "TNA",
    @Body("file_type") file_type: FileType,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({
            fileType:
              /(pdf|docx|vnd.openxmlformats-officedocument.wordprocessingml.document)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException("File is required");
    }

    const uploadDto: UploadFileDto = {
      project_id: projectId,
      uploaded_by_id,
      file_type: file_type,
      document_type,
    };

    return this.fileHandlingService.uploadFile(uploadDto, file);
  }

  /**
   * GET /projects/:projectId/files
   * Get all files for a project
   */
  @Get()
  getProjectFiles(@Param("projectId") projectId: string) {
    return this.fileHandlingService.getProjectFiles(projectId);
  }

  /**
   * GET /projects/:projectId/files/status
   * Check if both required files are uploaded
   */
  @Get("status")
  async getFilesStatus(@Param("projectId") projectId: string) {
    const files = await this.fileHandlingService.getProjectFiles(projectId);
    const hasProposal = files.some(
      (f) => f.document_type === "PROJECT_PROPOSAL",
    );
    const hasTNA = files.some((f) => f.document_type === "TNA");

    return {
      hasProposal,
      hasTNA,
      isComplete: hasProposal && hasTNA,
    };
  }

  /**
   * DELETE /projects/:projectId/files/:fileId
   * Delete a file
   */
  @Delete(":fileId")
  deleteFile(@Param("fileId") fileId: string) {
    return this.fileHandlingService.deleteFile(fileId);
  }
}
