import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiQuery } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectListDto } from "@/project-proposal/dto/project-list.dto";
import { DeleteProjectProposalResponseDto } from "@/project-proposal/dto/delete-project-proposal-response.dto";
import { ProjectSummaryResponseDto } from "@/project-proposal/dto/project-summary-response.dto";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
  ExportOneProjectDto,
  ExportRange,
  StatusCountsDto,
} from "@/project-proposal/dto";
import { ExportAllProjectDto } from "@/project-proposal/dto";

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
          "Get all project proposals with optional filtering by status or proponent. Use view=minimal for dropdown data (id, title, proponent_name, date only) limited to the latest 5 projects.",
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
          "Response format: 'minimal' returns id, project_title, proponent_name, sector, overall_success_rate, overall_confidence, and created_at for the latest 5 projects (ideal for dropdowns). Omit for full project data.",
        example: "minimal",
      }),
      ApiQuery({
        name: "search",
        required: false,
        type: String,
        description:
          "Search projects by project title, company name, or sector",
        example: "aquaculture",
      }),
      CommonDocs.paginatedResponse(
        ProjectListDto,
        "Projects list retrieved successfully",
        "/api/v1/projects",
        "List of all project proposals with essential fields, including the human-readable status label from the latest meta-evaluation",
        [
          {
            id: "550e8400-e29b-41d4-a716-446655440000",
            project_title: "Community-Based Aquaculture Development",
            proponent_name: "Barangay Farmers Association",
            sector: "Agriculture",
            budget: "850000",
            overall_success_rate: 85.5,
            status_label: "Likely Successful",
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
            status_label: "Moderate Risk",
            last_updated: "2026-01-18T09:15:00.000Z",
            status: "GRADUATED",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects"),
    );
  }

  static getStatusCounts() {
    return applyDecorators(
      ApiOperation({
        summary: "Get project status counts",
        description:
          'Get counts of projects by status. Returns an object with status as key and count as value, e.g.: {"INPROGRESS":5,"GRADUATED":0,"TERMINATED":1,"WITHDRAWN":0}',
      }),
      CommonDocs.standardResponse(
        StatusCountsDto,
        200,
        "Project status counts retrieved successfully",
        "/api/v1/projects/status-counts",
        'Returns an object with project status counts, e.g.: {"INPROGRESS":5,"GRADUATED":0,"TERMINATED":1,"WITHDRAWN":0}',
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/status-counts"),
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
          "Update project status. repayment_rate is required for GRADUATED, TERMINATED, and WITHDRAWN, and ignored for INPROGRESS.",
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

      ApiQuery({
        name: "range",
        required: false,
        enum: ExportRange,
        description:
          "Predefined date range filter. Cannot be used together with startDate/endDate.",
      }),

      ApiQuery({
        name: "startDate",
        required: false,
        type: String,
        example: "2026-01-01",
        description:
          "Start date for custom range (ISO format). Must be used together with endDate.",
      }),

      ApiQuery({
        name: "endDate",
        required: false,
        type: String,
        example: "2026-03-01",
        description:
          "End date for custom range (ISO format). Must be used together with startDate.",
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

  /**
   * GET /projects/export
   * Export all projects with optional date filters
   */
  static exportAllProjects() {
    return applyDecorators(
      ApiOperation({
        summary: "Export all projects",
        description:
          "Export all projects with optional date filters. Supports predefined ranges (quarterly, semiannual, annual) or custom date range (startDate and endDate).",
      }),
      CommonDocs.standardResponse(
        ExportAllProjectDto,
        200,
        "Projects exported successfully",
        "/api/v1/projects/export",
        "Returns a list of projects with full details ready for export",
        [
          {
            project_title: "AI-Powered Inventory System",
            company_name: "Tech Innovations Inc.",
            sector: "Technology",
            budget: "500000",
            success_score: 78.5,
            status_label: "Likely Successful",
            evaluated_at: "2026-02-04T07:52:46.902Z",
            project_status: "Completed",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/export"),
    );
  }

  /**
   * GET /projects/export/:projectId
   * Export single project by ID
   */
  static exportOneProject() {
    return applyDecorators(
      ApiOperation({
        summary: "Export single project",
        description:
          "Export a single project by its ID. Returns complete project evaluation data including section scores, analysis summary, and recommendations. This endpoint is used for generating a full PDF export.",
      }),
      CommonDocs.standardResponse(
        ExportOneProjectDto,
        200,
        "Project exported successfully",
        "/api/v1/projects/export/:projectId",
        "Returns the full project export data",
        {
          project_title: "Solar-Powered Community Water System",
          company_name: "Green Energy Solutions Ltd.",
          sector: "Renewable Energy",
          budget: "1200000",
          project_status: "INPROGRESS",
          success_score: 78.5,
          confidence_score: 85,
          status_label: "Moderate Risk",
          evaluated_at: "2026-03-04T04:20:45.441Z",
          analysis_summary: {
            strengths: "Strong technical foundation with experienced team.",
            areas_for_attention:
              "Timeline may need adjustment for procurement phase.",
            market_assessment: "Growing demand for renewable energy solutions.",
          },
          section_factors: [
            {
              factor_name: "Technical Viability",
              success_label: "High",
            },
          ],
          recommendations: [
            {
              category: "Technical",
              title: "Strengthen Technical Viability Implementation",
              description:
                "Focus on strengthening key areas identified during evaluation.",
              impact_level: "High Impact",
              action_items: [
                {
                  description:
                    "Strengthen monitoring and evaluation framework with clear KPIs",
                },
              ],
            },
          ],
        },
      ),
      CommonDocs.notFoundResponse(
        "Project",
        "/api/v1/projects/export/:projectId",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/export/:projectId"),
    );
  }
}
