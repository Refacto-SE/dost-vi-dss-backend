import { applyDecorators } from "@nestjs/common";
import {
  ApiOperation,
  ApiResponse,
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
   * Documentation for POST /files/upload
   * Upload project files
   */
  static upload() {
    return applyDecorators(
      ApiOperation({
        summary: "Upload project files",
        description:
          "Upload TNA and Project Proposal documents. Accepts PDF or DOCX files up to 10MB each. Both files are required. Returns array with both uploaded file metadata.",
      }),
      ApiConsumes("multipart/form-data"),
      ApiBody({
        schema: {
          type: "object",
          required: ["project_proposal", "tna"],
          properties: {
            project_proposal: {
              type: "string",
              format: "binary",
              description: "Project proposal file (PDF or DOCX, max 10MB)",
            },
            tna: {
              type: "string",
              format: "binary",
              description: "TNA file (PDF or DOCX, max 10MB)",
            },
          },
        },
      }),
      CommonDocs.paginatedResponse(
        FileResponseDto,
        "Files uploaded successfully",
        "/api/v1/files/upload",
        "Returns array with both uploaded files information",
        [
          {
            document_type: "PROJECT_PROPOSAL",
            filename: "proposal.pdf",
            storage_path: "/uploads/1738512000000_proposal.pdf",
            uploaded_at: "2026-02-02T10:00:00.000Z",
            file_type: "PDF",
          },
          {
            document_type: "TNA",
            filename: "tna.pdf",
            storage_path: "/uploads/1738512000000_tna.pdf",
            uploaded_at: "2026-02-02T10:00:00.000Z",
            file_type: "PDF",
          },
        ],
      ),
      ApiResponse({
        status: 400,
        description: "Invalid file type or size exceeds 10MB limit",
        schema: {
          example: {
            success: false,
            statusCode: 400,
            message: "File size exceeds 10MB limit",
            timestamp: "2026-02-03T10:00:00.000Z",
            path: "/api/v1/files/upload",
            correlationId: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
      }),
      ApiResponse({
        status: 400,
        description:
          "Missing required files or file type is not PDF or DOCX format",
        schema: {
          example: {
            success: false,
            statusCode: 400,
            message: "Both TNA and Proposal files are required",
            timestamp: "2026-02-03T10:00:00.000Z",
            path: "/api/v1/files/upload",
            correlationId: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
      }),
      ApiResponse({
        status: 400,
        description:
          "Identical files were uploaded for project proposal and tna",
        schema: {
          example: {
            success: false,
            statusCode: 400,
            message:
              "The same file cannot be uploaded for both project proposal and TNA",
            timestamp: "2026-02-03T10:00:00.000Z",
            path: "/api/v1/files/upload",
            correlationId: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
      }),
      CommonDocs.badRequestResponse(
        "Invalid file type or size exceeds 10MB",
        "/api/v1/files/upload",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/files/upload"),
    );
  }
}
