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
      ApiResponse({
        status: 201,
        description:
          "Project created with placeholder values pending ML extraction",
        type: ProjectProposalResponseDto,
        schema: {
          example: {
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
        },
      }),
      CommonDocs.badRequestResponse("Invalid input data - validation failed"),
      CommonDocs.unauthorizedResponse(),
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
      ApiResponse({
        status: 200,
        description: "Projects retrieved successfully",
        schema: {
          example: [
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
              project_sections: [
                {
                  id: "1f0f8400-e29b-41d4-a716-446655440000",
                  section_id: "160e8400-e29b-41d4-a716-446655440099",
                  section: {
                    id: "160e8400-e29b-41d4-a716-446655440099",
                    name: "Financial Viability",
                    description: "Assesses cash flow, debt, and reserves",
                  },
                },
              ],
              project_files: [
                {
                  id: "880e8400-e29b-41d4-a716-446655440003",
                  filename: "project_proposal_2026.pdf",
                  file_type: "PDF",
                  document_type: "PROJECT_PROPOSAL",
                  uploaded_at: "2026-01-16T14:20:00.000Z",
                },
              ],
            },
          ],
        },
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /project-proposals/search
   * Search project proposals
   */
  static search() {
    return applyDecorators(
      ApiQuery({
        name: "query",
        required: false,
        type: String,
        description:
          "Search across project name, sector, or submission date (YYYY-MM-DD)",
        example: "Solar",
      }),
      ApiResponse({
        status: 200,
        description: "Projects retrieved successfully",
        schema: {
          example: [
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
        },
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /project-proposals/filter
   * Filter project proposals
   */
  static filter() {
    return applyDecorators(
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
      ApiResponse({
        status: 200,
        description: "Projects retrieved successfully",
      }),
      CommonDocs.unauthorizedResponse(),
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
      ApiResponse({
        status: 200,
        description: "Project retrieved successfully",
        type: ProjectProposalResponseDto,
      }),
      CommonDocs.notFoundResponse("Project"),
      CommonDocs.unauthorizedResponse(),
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
      ApiResponse({
        status: 200,
        description: "Project updated successfully",
        type: ProjectProposalResponseDto,
      }),
      CommonDocs.notFoundResponse("Project"),
      CommonDocs.unauthorizedResponse(),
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
      ApiResponse({
        status: 200,
        description: "Status updated successfully",
        type: ProjectProposalResponseDto,
      }),
      CommonDocs.notFoundResponse("Project"),
      CommonDocs.unauthorizedResponse(),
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
      }),
      CommonDocs.notFoundResponse("Project"),
      CommonDocs.unauthorizedResponse(),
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
          example: {
            hasProposal: true,
            hasTNA: false,
            isComplete: false,
          },
        },
      }),
      CommonDocs.unauthorizedResponse(),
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
          example: {
            id: "880e8400-e29b-41d4-a716-446655440003",
            project_id: "550e8400-e29b-41d4-a716-446655440000",
            uploaded_by_id: "660e8400-e29b-41d4-a716-446655440001",
            file_type: "PDF",
            document_type: "PROJECT_PROPOSAL",
            filename: "project_proposal_2026.pdf",
            storage_path: "/uploads/1706000000_project_proposal_2026.pdf",
            uploaded_at: "2026-01-16T14:20:00.000Z",
          },
        },
      }),
      CommonDocs.notFoundResponse("File"),
      CommonDocs.unauthorizedResponse(),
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
          example: {
            message:
              "Project with ID 550e8400-e29b-41d4-a716-446655440000 successfully deleted",
          },
        },
      }),
      CommonDocs.notFoundResponse("Project"),
      CommonDocs.unauthorizedResponse(),
    );
  }
}
