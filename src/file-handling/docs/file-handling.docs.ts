import { applyDecorators } from "@nestjs/common";
import {
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { FileResponseDto } from "@/file-handling/dto/file-response.dto";

/**
 * Swagger documentation for File Handling endpoints
 */
export class FileHandlingDocs {
  /**
   * Documentation for POST /projects/:projectId/files
   * Upload project files
   */
  static upload() {
    return applyDecorators(
      ApiOperation({
        summary: "Upload project files",
        description:
          "Upload TNA and Project Proposal document. Accepts PDF or DOCX files up to 35MB. Only one file per document type per project is allowed.",
      }),
      ApiConsumes("multipart/form-data"),
      ApiParam({
        name: "projectId",
        type: String,
        description: "UUID of the project",
        example: "550e8400-e29b-41d4-a716-446655440000",
      }),
      ApiBody({
        schema: {
          type: "object",
          required: ["file", "uploaded_by_id"],
          properties: {
            file: {
              type: "string",
              format: "binary",
              description: "The file to upload (PDF or DOCX, max 35MB)",
            },
            uploaded_by_id: {
              type: "string",
              format: "uuid",
              description: "UUID of the user uploading the file",
              example: "660e8400-e29b-41d4-a716-446655440001",
            },
          },
        },
      }),
      CommonDocs.standardResponse(
        FileResponseDto,
        201,
        "File uploaded successfully",
        "/api/v1/projects/:projectId/files",
        "Returns uploaded file information",
        {
          id: "880e8400-e29b-41d4-a716-446655440003",
          project_id: "550e8400-e29b-41d4-a716-446655440000",
          uploaded_by_id: "660e8400-e29b-41d4-a716-446655440001",
          file_type: "PDF",
          document_type: "PROJECT_PROPOSAL",
          filename: "project_proposal_2026.pdf",
          storage_path: "/uploads/1706000000_project_proposal_2026.pdf",
          uploaded_at: "2026-01-22T14:30:00.000Z",
        },
      ),
      ApiResponse({
        status: 400,
        description: "Invalid file type or size exceeds 35MB limit",
        schema: {
          example: {
            statusCode: 400,
            message: "File size exceeds 35MB limit",
            error: "Bad Request",
          },
        },
      }),
      ApiResponse({
        status: 400,
        description:
          "File type of the uploaded file is not in DOCS or PDF format",
        schema: {
          example: {
            statusCode: 400,
            message: "Only PDF and DOCX files are allowed",
            error: "Bad Request",
          },
        },
      }),
      ApiResponse({
        status: 400,
        description:
          "Identical files were uploaded for project proposal and tna",
        schema: {
          example: {
            statusCode: 400,
            message:
              "The same file cannot be uploaded for both project proposal and TNA",
            error: "Bad Request",
          },
        },
      }),
      CommonDocs.badRequestResponse(
        "Invalid file type or size exceeds 35MB",
        "/api/v1/projects/:projectId/files",
      ),
      CommonDocs.conflictResponse(
        "File of this document type already exists for this project",
        "/api/v1/projects/:projectId/files",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:projectId/files"),
    );
  }

  /**
   * Documentation for GET /projects/:projectId/files
   * List project files
   */
  static list() {
    return applyDecorators(
      ApiOperation({
        summary: "List project files",
        description: "Get all files uploaded for the project, newest first",
      }),
      CommonDocs.paginatedResponse(
        FileResponseDto,
        "Project files retrieved successfully",
        "/api/v1/projects/:projectId/files",
        "List of uploaded files",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:projectId/files"),
    );
  }

  /**
   * Documentation for GET /projects/:projectId/files/status
   * Check required files status
   */
  static status() {
    return applyDecorators(
      ApiOperation({
        summary: "Check required files",
        description: "Indicates if both PROJECT_PROPOSAL and TNA files exist",
      }),
      ApiResponse({
        status: 200,
        description: "Status returned",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "File status retrieved successfully",
            },
            timestamp: { type: "string", format: "date-time" },
            path: {
              type: "string",
              example: "/api/v1/projects/:projectId/files/status",
            },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                hasProposal: { type: "boolean", example: true },
                hasTNA: { type: "boolean", example: false },
                isComplete: { type: "boolean", example: false },
              },
            },
          },
        },
      }),
      CommonDocs.unauthorizedResponse(
        "/api/v1/projects/:projectId/files/status",
      ),
    );
  }

  /**
   * Documentation for DELETE /projects/:projectId/files/:fileId
   * Delete file
   */
  static delete() {
    return applyDecorators(
      ApiOperation({
        summary: "Delete file",
        description: "Delete a specific uploaded file by its ID",
      }),
      ApiResponse({
        status: 200,
        description: "File deleted",
        schema: {
          example: {
            message:
              "File 880e8400-e29b-41d4-a716-446655440003 successfully deleted",
          },
        },
      }),
      CommonDocs.notFoundResponse(
        "File",
        "/api/v1/projects/:projectId/files/:fileId",
      ),
      CommonDocs.unauthorizedResponse(
        "/api/v1/projects/:projectId/files/:fileId",
      ),
    );
  }
}
