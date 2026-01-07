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

@Controller("files")
export class FileHandlingController {
  constructor(private readonly fileHandlingService: FileHandlingService) {}

  /**
   * POST /files/upload
   * Upload a file (TNA or Project Proposal)
   */
  @Post("upload")
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(
    @Body() uploadDto: UploadFileDto,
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

    return this.fileHandlingService.uploadFile(uploadDto, file);
  }

  /**
   * POST /files/replace/:projectId/:documentType
   * Replace existing file
   */
  @Post("replace/:projectId/:documentType")
  @UseInterceptors(FileInterceptor("file"))
  async replaceFile(
    @Param("projectId") projectId: string,
    @Param("documentType") documentType: "PROJECT_PROPOSAL" | "TNA",
    @Body() uploadDto: UploadFileDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }),
          new FileTypeValidator({
            fileType:
              /(pdf|docx|vnd.openxmlformats-officedocument.wordprocessingml.document)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.fileHandlingService.replaceFile(
      projectId,
      documentType,
      uploadDto,
      file,
    );
  }

  /**
   * GET /files/project/:projectId
   * Get all files for a project
   */
  @Get("project/:projectId")
  getProjectFiles(@Param("projectId") projectId: string) {
    return this.fileHandlingService.getProjectFiles(projectId);
  }

  /**
   * GET /files/:fileId
   * Get file metadata by ID
   */
  @Get(":fileId")
  getFileById(@Param("fileId") fileId: string) {
    return this.fileHandlingService.getFileById(fileId);
  }

  /**
   * GET /files/project/:projectId/:documentType
   * Get specific document type for a project
   */
  @Get("project/:projectId/:documentType")
  getFileByDocumentType(
    @Param("projectId") projectId: string,
    @Param("documentType") documentType: "PROJECT_PROPOSAL" | "TNA",
  ) {
    return this.fileHandlingService.getFileByDocumentType(
      projectId,
      documentType,
    );
  }

  /**
   * GET /files/:fileId/path
   * Get file storage path (for internal ML Service use)
   */
  @Get(":fileId/path")
  getFilePath(@Param("fileId") fileId: string) {
    return this.fileHandlingService.getFilePath(fileId);
  }

  /**
   * GET /files/evaluation/:projectId
   * Get both file paths for evaluation (internal use by Evaluation Module)
   */
  @Get("evaluation/:projectId")
  getFilesForEvaluation(@Param("projectId") projectId: string) {
    return this.fileHandlingService.getFilesForEvaluation(projectId);
  }

  /**
   * DELETE /files/:fileId
   * Delete a file
   */
  @Delete(":fileId")
  deleteFile(@Param("fileId") fileId: string) {
    return this.fileHandlingService.deleteFile(fileId);
  }
}
