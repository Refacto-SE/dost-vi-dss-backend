import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiQuery } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectListDto } from "@/project-proposal/dto/project-list.dto";
import { DeleteProjectProposalResponseDto } from "@/project-proposal/dto/delete-project-proposal-response.dto";
import { ProjectSummaryResponseDto } from "@/project-proposal/dto/project-summary-response.dto";
import { ProjectStatus } from "@/generated/prisma/enums";

/**
 * Swagger documentation for Project Proposal endpoints
 */
export class ProjectProposalDocs {
  /**
   * Documentation for GET /projects
   * List all project proposals
   */
  static findAll() {
    return applyDecorators(
      ApiOperation({
        summary: "List all projects",
        description:
          "Get all project proposals with optional filtering by status or proponent. Use view=minimal for dropdown data (id, title, proponent_name, date only).",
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
      ApiQuery({
        name: "page",
        required: false,
        type: Number,
        description: "Page number for pagination (default: 1)",
        example: 1,
      }),
      ApiQuery({
        name: "limit",
        required: false,
        type: Number,
        description: "Number of items per page for pagination (default: 10)",
        example: 10,
      }),
      ApiQuery({
        name: "view",
        required: false,
        enum: ["minimal"],
        description:
          "Response format: 'minimal' returns only id, project_title, proponent_name, and created_at (ideal for dropdowns). Omit for full project data.",
        example: "minimal",
      }),
      CommonDocs.paginatedResponse(
        ProjectListDto,
        "Projects list retrieved successfully",
        "/api/v1/projects",
        "List of all project proposals with essential fields",
        [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            project_title: "Community-Based Aquaculture Development",
            proponent_name: "Barangay Farmers Association",
            sector: "Agriculture",
            budget: "850000",
            overall_success_rate: 85.5,
            last_updated: "2026-01-20T14:30:00.000Z",
            status: "INPROGRESS",
          },
          {
            id: "660e8400-e29b-41d4-a716-446655440001",
            project_title: "Solar Energy Installation for Rural Communities",
            proponent_name: "Green Energy Cooperative",
            sector: "Energy",
            budget: "1250000",
            overall_success_rate: 92.3,
            last_updated: "2026-01-18T09:15:00.000Z",
            status: "COMPLETED",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects"),
    );
  }

  /**
   * Documentation for GET /projects/search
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
        "/api/v1/projects/search",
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
            budget: "750000",
            sector: "Agriculture",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/search"),
    );
  }

  /**
   * Documentation for DELETE /projects/:id
   * Delete a project proposal
   */
  static delete() {
    return applyDecorators(
      ApiOperation({
        summary: "Delete a project",
        description:
          "Delete a project proposal by its UUID. Returns a success message if deleted successfully.",
      }),
      CommonDocs.standardResponse(
        DeleteProjectProposalResponseDto,
        200,
        "Project deleted successfully",
        "/api/v1/projects/:id",
        "Project was successfully deleted",
      ),
      CommonDocs.notFoundResponse("Project", "/api/v1/projects/:id"),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:id"),
    );
  }

  /**
   * Documentation for PATCH /projects/:id/status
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
        "/api/v1/projects/:id/status",
        "Updated project with new status",
      ),
      CommonDocs.notFoundResponse("Project", "/api/v1/projects/:id/status"),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:id/status"),
    );
  }

  /**
   * Documentation for PATCH /projects/:id/summary
   * Update project summary data
   */
  static updateSummary() {
    return applyDecorators(
      ApiOperation({
        summary: "Update project summary",
        description:
          "Partially update project title, budget, sector, and proponent name",
      }),
      CommonDocs.standardResponse(
        ProjectSummaryResponseDto,
        200,
        "Project summary updated successfully",
        "/api/v1/projects/:id/summary",
        "Returns the updated project summary including analysis_date",
      ),
      CommonDocs.notFoundResponse("Project", "/api/v1/projects/:id/summary"),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:id/summary"),
    );
  }
}
