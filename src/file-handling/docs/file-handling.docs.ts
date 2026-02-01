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
      ApiBody({
        schema: {
          type: "object",
          required: ["project_proposal", "tna"],
          properties: {
            project_proposal: {
              type: "string",
              format: "binary",
              description: "The file to upload (PDF or DOCX, max 35MB)",
            },
            tna: {
              type: "string",
              format: "binary",
              description: "TNA file (PDF or DOCX, max 35MB)",
            },
          },
        },
      }),
      CommonDocs.standardResponse(
        FileResponseDto,
        201,
        "File uploaded successfully",
        "/api/v1files/upload",
        "Returns uploaded file information",
        {
          id: "880e8400-e29b-41d4-a716-446655440003",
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
        "/api/v1/files/upload",
      ),
      CommonDocs.conflictResponse(
        "File of this document type already exists for this project",
        "/api/v1/files/upload",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/files/upload"),
    );
  }
}
