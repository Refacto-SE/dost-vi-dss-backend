import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  BadRequestException,
  UploadedFiles,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { UploadFileDto } from "@/file-handling/dto/upload-file.dto";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { FileHandlingDocs } from "@/file-handling/docs/file-handling.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("files")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "projects/:projectId/files", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class FileHandlingController {
  constructor(private readonly fileHandlingService: FileHandlingService) {}

  /**
   * POST /projects/:projectId/files
   * Upload a file (TNA and Project Proposal)
   */
  @Post()
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: "project_proposal", maxCount: 1 },
      { name: "tna", maxCount: 1 },
    ]),
  )
  @FileHandlingDocs.upload()
  @ResponseMessage("Files uploaded successfully")
  async uploadFile(
    @Param("projectId") projectId: string,
    @Body("uploaded_by_id") uploaded_by_id: string,
    @UploadedFiles()
    files: {
      project_proposal: Express.Multer.File[];
      tna: Express.Multer.File[];
    },
  ) {
    const proposal = files.project_proposal?.[0];
    const tna = files.tna?.[0];

    if (!proposal || !tna) {
      throw new BadRequestException("Both TNA and Proposal files are required");
    }

    const updatedUploadDto: UploadFileDto = {
      project_id: projectId,
      uploaded_by_id: uploaded_by_id,
    };
    return this.fileHandlingService.uploadFile(updatedUploadDto, {
      project_proposal: proposal,
      tna: tna,
    });
  }

  /**
   * GET /projects/:projectId/files
   * Get all files for a project
   */
  @Get()
  @FileHandlingDocs.list()
  @ResponseMessage("Project files retrieved successfully")
  getProjectFiles(@Param("projectId") projectId: string) {
    return this.fileHandlingService.getProjectFiles(projectId);
  }

  /**
   * GET /projects/:projectId/files/status
   * Check if both required files are uploaded
   */
  @Get("status")
  @FileHandlingDocs.status()
  @ResponseMessage("File upload status retrieved successfully")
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
  @FileHandlingDocs.delete()
  deleteFile(@Param("fileId") fileId: string) {
    return this.fileHandlingService.deleteFile(fileId);
  }
}
