import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectStatus } from "@/generated/prisma/enums";

/**
 * Swagger documentation for Project Proposal endpoints
 */
export class ProjectProposalDocs {
  /**
   * Documentation for POST /project-proposals
   * Create new project proposal
   */
  static create() {
    return applyDecorators(
      ApiOperation({
        summary: "Create project proposal",
        description:
          "Create a new project proposal. Most fields will be auto-extracted from uploaded documents by ML service. Status is automatically set to INPROGRESS.",
      }),
      CommonDocs.standardResponse(
        ProjectProposalResponseDto,
        201,
        "Project created successfully",
        "/api/v1/project-proposals",
        "Project created with placeholder values pending ML extraction",
        {
          id: "550e8400-e29b-41d4-a716-446655440000",
          proponent_id: "770e8400-e29b-41d4-a716-446655440002",
          project_title: "Pending Extraction",
          status: "INPROGRESS",
          overall_success_score: 0,
          budget: 0,
          duration_months: 0,
          sector: null,
          proponent: {
            id: "770e8400-e29b-41d4-a716-446655440002",
            name: "Pending Extraction",
            email: "pending@extraction.temp",
            address: "Pending Extraction",
            contact_number: "Pending",
          },
          created_at: "2026-01-22T14:00:00.000Z",
        },
      ),
      CommonDocs.badRequestResponse(
        "Invalid input data - validation failed",
        "/api/v1/project-proposals",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals"),
    );
  }

  /**
   * Documentation for GET /project-proposals
   * List all project proposals
   */
  static findAll() {
    return applyDecorators(
      ApiOperation({
        summary: "List all projects",
        description:
          "Get all project proposals with optional filtering by status or proponent. Returns array of projects with basic information.",
      }),
      ApiQuery({
        name: "status",
        required: false,
        enum: ProjectStatus,
        description: "Filter by project status",
        example: "INPROGRESS",
      }),
      ApiQuery({
        name: "proponent_id",
        required: false,
        type: String,
        description: "Filter by proponent UUID",
        example: "770e8400-e29b-41d4-a716-446655440002",
      }),
      CommonDocs.paginatedResponse(
        ProjectProposalResponseDto,
        "Projects list retrieved successfully",
        "/api/v1/project-proposals",
        "List of all project proposals",
        [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            project_title: "Community-Based Aquaculture Development",
            status: "INPROGRESS",
            overall_success_score: 78.5,
            proponent: {
              name: "Barangay Farmers Association",
              email: "contact@bfa.org.ph",
              address: "Brgy. San Isidro, Dumaguete City",
              contact_number: "+63-917-123-4567",
            },
            created_at: "2026-01-15T10:30:00.000Z",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals"),
    );
  }

  /**
   * Documentation for GET /project-proposals/search
   * Search project proposals
   */
  static search() {
    return applyDecorators(
      ApiOperation({
        summary: "Search projects",
        description:
          "Search across project proposals by project name, sector, or submission date",
      }),
      ApiQuery({
        name: "query",
        required: false,
        type: String,
        description:
          "Search across project name, sector, or submission date (YYYY-MM-DD)",
        example: "Solar",
      }),
      CommonDocs.paginatedResponse(
        ProjectProposalResponseDto,
        "Search results retrieved successfully",
        "/api/v1/project-proposals/search",
        "Projects matching search criteria",
        [
          {
            id: "8e82a6cb-b82d-497e-98d7-3bec4a2e45d8",
            proponent_id: "7f6468ba-80b7-47cc-bd7b-a1ad92e98ab8",
            project_title: "AI-Powered Agricultural Monitoring System",
            status: "INPROGRESS",
            created_at: "2026-01-15T10:13:16.651Z",
            prediction_summary: null,
            overall_success_score: 0,
            budget: 750000,
            duration_months: 18,
            sector: "Agriculture",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/search"),
    );
  }

  /**
   * Documentation for GET /project-proposals/filter
   * Filter project proposals
   */
  static filter() {
    return applyDecorators(
      ApiOperation({
        summary: "Filter projects",
        description:
          "Filter project proposals by date range, sector, and success rate range. Returns projects matching all provided criteria.",
      }),
      ApiQuery({
        name: "dateFrom",
        required: false,
        type: String,
        description: "Filter from date (YYYY-MM-DD)",
        example: "2026-01-01",
      }),
      ApiQuery({
        name: "dateTo",
        required: false,
        type: String,
        description: "Filter to date (YYYY-MM-DD)",
        example: "2026-01-31",
      }),
      ApiQuery({
        name: "sector",
        required: false,
        type: String,
        description: "Filter by sector",
        example: "Agriculture",
      }),
      ApiQuery({
        name: "minSuccessRate",
        required: false,
        type: String,
        description: "Minimum success rate (0-100)",
        example: "50",
      }),
      ApiQuery({
        name: "maxSuccessRate",
        required: false,
        type: String,
        description: "Maximum success rate (0-100)",
        example: "90",
      }),
      CommonDocs.paginatedResponse(
        ProjectProposalResponseDto,
        "Filtered projects retrieved successfully",
        "/api/v1/project-proposals/filter",
        "Projects matching filter criteria",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/filter"),
    );
  }

  /**
   * Documentation for GET /project-proposals/:id
   * Get single project proposal
   */
  static findOne() {
    return applyDecorators(
      ApiOperation({
        summary: "Get project by ID",
        description:
          "Get detailed information for a specific project including proponent, sections, and uploaded files",
      }),
      CommonDocs.standardResponse(
        ProjectProposalResponseDto,
        200,
        "Project details retrieved successfully",
        "/api/v1/project-proposals/:id",
        "Detailed project information",
      ),
      CommonDocs.notFoundResponse("Project", "/api/v1/project-proposals/:id"),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/:id"),
    );
  }

  /**
   * Documentation for PATCH /project-proposals/:id
   * Update project proposal
   */
  static update() {
    return applyDecorators(
      ApiOperation({
        summary: "Update project proposal",
        description: "Update project fields such as title, status, or budget",
      }),
      CommonDocs.standardResponse(
        ProjectProposalResponseDto,
        200,
        "Project updated successfully",
        "/api/v1/project-proposals/:id",
        "Updated project information",
      ),
      CommonDocs.notFoundResponse("Project", "/api/v1/project-proposals/:id"),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/:id"),
    );
  }

  /**
   * Documentation for PATCH /project-proposals/:id/status
   * Update project status
   */
  static updateStatus() {
    return applyDecorators(
      ApiOperation({
        summary: "Update project status",
        description:
          "Update only the project status (INPROGRESS, TERMINATED, etc.)",
      }),
      CommonDocs.standardResponse(
        ProjectProposalResponseDto,
        200,
        "Project status updated successfully",
        "/api/v1/project-proposals/:id/status",
        "Updated project with new status",
      ),
      CommonDocs.notFoundResponse(
        "Project",
        "/api/v1/project-proposals/:id/status",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/:id/status"),
    );
  }

  /**
   * Documentation for POST /project-proposals/:id/sections
   * Add sections to project
   */
  static addSections() {
    return applyDecorators(
      ApiOperation({
        summary: "Assign evaluation sections",
        description:
          "Add one or more section IDs to the project. Duplicates are skipped.",
      }),
      ApiResponse({
        status: 200,
        description:
          "Sections added (duplicates ignored). Empty response body.",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: "Sections added successfully" },
            timestamp: { type: "string", format: "date-time" },
            path: {
              type: "string",
              example: "/api/v1/project-proposals/:id/sections",
            },
            correlationId: { type: "string", format: "uuid" },
          },
        },
      }),
      CommonDocs.notFoundResponse(
        "Project",
        "/api/v1/project-proposals/:id/sections",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/:id/sections"),
    );
  }

  /**
   * Documentation for GET /project-proposals/:id/files/status
   * Check required files
   */
  static checkFilesStatus() {
    return applyDecorators(
      ApiOperation({
        summary: "Check required files",
        description:
          "Returns whether both PROJECT_PROPOSAL and TNA files exist for the project",
      }),
      ApiResponse({
        status: 200,
        description: "File status returned",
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
              example: "/api/v1/project-proposals/:id/files/status",
            },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                hasProposal: { type: "boolean", example: true },
                hasTNA: { type: "boolean", example: true },
                isComplete: { type: "boolean", example: true },
              },
            },
          },
        },
      }),
      CommonDocs.unauthorizedResponse(
        "/api/v1/project-proposals/:id/files/status",
      ),
    );
  }

  /**
   * Documentation for GET /project-proposals/:id/files/:documentType
   * Get project file metadata
   */
  static getProjectFile() {
    return applyDecorators(
      ApiOperation({
        summary: "Get project file metadata",
        description:
          "Fetch a specific file record by document type (PROJECT_PROPOSAL or TNA)",
      }),
      ApiResponse({
        status: 200,
        description: "File metadata returned",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "File metadata retrieved successfully",
            },
            timestamp: { type: "string", format: "date-time" },
            path: {
              type: "string",
              example: "/api/v1/project-proposals/:id/files/:documentType",
            },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                  format: "uuid",
                  example: "880e8400-e29b-41d4-a716-446655440003",
                },
                project_id: {
                  type: "string",
                  format: "uuid",
                  example: "550e8400-e29b-41d4-a716-446655440000",
                },
                uploaded_by_id: {
                  type: "string",
                  format: "uuid",
                  example: "660e8400-e29b-41d4-a716-446655440001",
                },
                file_type: { type: "string", example: "PDF" },
                document_type: { type: "string", example: "PROJECT_PROPOSAL" },
                filename: {
                  type: "string",
                  example: "project_proposal_2026.pdf",
                },
                storage_path: {
                  type: "string",
                  example: "/uploads/1706000000_project_proposal_2026.pdf",
                },
                uploaded_at: {
                  type: "string",
                  format: "date-time",
                  example: "2026-01-16T14:20:00.000Z",
                },
              },
            },
          },
        },
      }),
      CommonDocs.notFoundResponse(
        "File",
        "/api/v1/project-proposals/:id/files/:documentType",
      ),
      CommonDocs.unauthorizedResponse(
        "/api/v1/project-proposals/:id/files/:documentType",
      ),
    );
  }

  /**
   * Documentation for DELETE /project-proposals/:id
   * Delete project proposal
   */
  static remove() {
    return applyDecorators(
      ApiOperation({
        summary: "Delete project",
        description: "Delete a project proposal (ADMIN only)",
      }),
      ApiResponse({
        status: 200,
        description: "Project deleted",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Project deleted successfully",
            },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/project-proposals/:id" },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  example:
                    "Project with ID 550e8400-e29b-41d4-a716-446655440000 successfully deleted",
                },
              },
            },
          },
        },
      }),
      CommonDocs.notFoundResponse("Project", "/api/v1/project-proposals/:id"),
      CommonDocs.unauthorizedResponse("/api/v1/project-proposals/:id"),
    );
  }
}
