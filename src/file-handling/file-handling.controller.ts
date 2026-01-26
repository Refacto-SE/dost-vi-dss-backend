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
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";
import { Roles } from "@/auth/decorator/roles.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";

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
  @ApiOperation({
    summary: "Upload project files",
    description:
      "Upload TNA and Project Proposal document. Accepts PDF or DOCX files up to 10MB. Only one file per document type per project is allowed.",
  })
  @ApiConsumes("multipart/form-data")
  @ApiParam({
    name: "projectId",
    type: String,
    description: "UUID of the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "uploaded_by_id", "document_type"],
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "The file to upload (PDF or DOCX, max 10MB)",
        },
        uploaded_by_id: {
          type: "string",
          format: "uuid",
          description: "UUID of the user uploading the file",
          example: "660e8400-e29b-41d4-a716-446655440001",
        },
        document_type: {
          type: "string",
          enum: ["PROJECT_PROPOSAL", "TNA"],
          description: "Type of document being uploaded",
          example: "PROJECT_PROPOSAL",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: "File uploaded successfully",
    type: FileResponseDto,
    schema: {
      example: [
        {
          id: "880e8400-e29b-41d4-a716-446655440003",
          project_id: "550e8400-e29b-41d4-a716-446655440000",
          uploaded_by_id: "660e8400-e29b-41d4-a716-446655440001",
          file_type: "PDF",
          document_type: "PROJECT_PROPOSAL",
          filename: "project_proposal_2026.pdf",
          storage_path: "/uploads/1706000000_project_proposal_2026.pdf",
          uploaded_at: "2026-01-22T14:30:00.000Z",
          uploaded_by: {
            id: "660e8400-e29b-41d4-a716-446655440001",
            name: "Dr. Maria Santos",
            email: "maria.santos@dost.gov.ph",
          },
        },
        {
          id: "990e8400-e29b-41d4-a716-446655440004",
          project_id: "550e8400-e29b-41d4-a716-446655440000",
          uploaded_by_id: "660e8400-e29b-41d4-a716-446655440001",
          file_type: "PDF",
          document_type: "TNA",
          filename: "tna_2026.pdf",
          storage_path: "/uploads/1706000000_tna_2026.pdf",
          uploaded_at: "2026-01-22T14:30:00.000Z",
          uploaded_by: {
            id: "660e8400-e29b-41d4-a716-446655440001",
            name: "Dr. Maria Santos",
            email: "maria.santos@dost.gov.ph",
          },
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: "Invalid file type or size exceeds 10MB limit",
    schema: {
      example: {
        statusCode: 400,
        message: "File size exceeds 10MB limit",
        error: "Bad Request",
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "File type of the uploaded file is not in DOCS or PDF format",
    schema: {
      example: {
        statusCode: 400,
        message: "Only PDF and DOCX files are allowed",
        error: "Bad Request",
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Identical files was uploaded for project proposal and tna",
    schema: {
      example: {
        statusCode: 400,
        message:
          "The same file cannot be uploaded for both project proposal and TNA",
        error: "Bad Request",
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: "File of this document type already exists for this project",
    schema: {
      example: {
        statusCode: 409,
        message:
          "A file with document type PROJECT_PROPOSAL already exists for this project",
        error: "Conflict",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  async uploadFile(
    @Param("projectId") projectId: string,
    @Body("uploaded_by_id") uploaded_by_id: string,
    @Body("document_type") document_type: "PROJECT_PROPOSAL" | "TNA",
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

    const uploadDto: UploadFileDto = {
      project_id: projectId,
      uploaded_by_id,
      document_type,
      files: { project_proposal: proposal, tna: tna },
    };

    return this.fileHandlingService.uploadFile(uploadDto, {
      project_proposal: proposal,
      tna: tna,
    });
  }

  /**
   * GET /projects/:projectId/files
   * Get all files for a project
   */
  @Get()
  @ApiOperation({
    summary: "List project files",
    description: "Get all files uploaded for the project, newest first",
  })
  @ApiResponse({
    status: 200,
    description: "Files retrieved",
    type: FileResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  getProjectFiles(@Param("projectId") projectId: string) {
    return this.fileHandlingService.getProjectFiles(projectId);
  }

  /**
   * GET /projects/:projectId/files/status
   * Check if both required files are uploaded
   */
  @Get("status")
  @ApiOperation({
    summary: "Check required files",
    description: "Indicates if both PROJECT_PROPOSAL and TNA files exist",
  })
  @ApiResponse({
    status: 200,
    description: "Status returned",
    schema: {
      example: {
        hasProposal: true,
        hasTNA: false,
        isComplete: false,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  @ApiOperation({
    summary: "Delete file",
    description: "Delete a specific uploaded file by its ID",
  })
  @ApiResponse({
    status: 200,
    description: "File deleted",
    schema: {
      example: {
        message:
          "File 880e8400-e29b-41d4-a716-446655440003 successfully deleted",
      },
    },
  })
  @ApiResponse({ status: 404, description: "File not found" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  deleteFile(@Param("fileId") fileId: string) {
    return this.fileHandlingService.deleteFile(fileId);
  }
}
