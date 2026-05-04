import { applyDecorators } from "@nestjs/common";
import {
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";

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
          "Upload TNA and Project Proposal documents. Accepts PDF or DOCX files up to 100MB each. Both files are required. Returns array with both uploaded file metadata.",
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
              description: "Project proposal file (PDF or DOCX, max 100MB)",
            },
            tna: {
              type: "string",
              format: "binary",
              description: "TNA file (PDF or DOCX, max 100MB)",
            },
          },
        },
      }),
      ApiResponse({
        status: 201,
        description: "Files uploaded successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 201 },
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  document_type: {
                    type: "string",
                    example: "PROJECT_PROPOSAL",
                  },
                  filename: { type: "string", example: "proposal.pdf" },
                  file_token: {
                    type: "string",
                    example: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
                  },
                  uploaded_at: {
                    type: "string",
                    example: "2026-02-02T10:00:00.000Z",
                  },
                  file_type: { type: "string", example: "PDF" },
                },
              },
              example: [
                {
                  document_type: "PROJECT_PROPOSAL",
                  filename: "proposal.pdf",
                  file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
                  uploaded_at: "2026-02-02T10:00:00.000Z",
                  file_type: "PDF",
                },
                {
                  document_type: "TNA",
                  filename: "tna.pdf",
                  file_token: "TNA_1738512000000_tna.pdf",
                  uploaded_at: "2026-02-02T10:00:00.000Z",
                  file_type: "PDF",
                },
              ],
            },
            timestamp: { type: "string", example: "2026-02-03T10:00:00.000Z" },
            path: { type: "string", example: "/api/v1/files/upload" },
          },
        },
      }),
      ApiResponse({
        status: 400,
        description: "Invalid file type or size exceeds 100MB limit",
        schema: {
          example: {
            success: false,
            statusCode: 400,
            message: "File size exceeds 100MB limit",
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
        "Invalid file type or size exceeds 100MB",
        "/api/v1/files/upload",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/files/upload"),
    );
  }
}
