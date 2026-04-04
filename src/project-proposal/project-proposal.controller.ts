import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Query,
  Delete,
} from "@nestjs/common";
import { UpdateProjectSummaryDto } from "@/project-proposal/dto";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { ProjectProposalDocs } from "@/project-proposal/docs/project-proposal.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { PaginationParams } from "@/common/dto/pagination.dto";
import { GetProjectsQueryDto } from "@/project-proposal/dto";
import { ExportQueryDto } from "@/project-proposal/dto";
import { EVALUATOR_AND_ADMIN } from "@/common/constants";

@ApiTags("projects")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "projects", version: "1" })
@Roles(...EVALUATOR_AND_ADMIN)
export class ProjectProposalController {
  constructor(
    private readonly projectProposalService: ProjectProposalService,
  ) {}

  /**
   * GET /projects
   * Get all project proposals with optional filters
   * Query params: status, proponent_id, view, page, limit, search
   *
   * View options:
   * - default: Full project data with proponent and sections
   * - minimal: Lightweight project data (latest 5 projects) including:
   *   id, title, proponent_name, created_at, sector,
   *   overall_success_rate, overall_confidence
   */
  @Get()
  @ProjectProposalDocs.findAll()
  @ResponseMessage("Project proposals retrieved successfully")
  findAll(@Query() query: GetProjectsQueryDto) {
    const { status, proponent_id, page, limit, view, search } = query;

    const pagination: PaginationParams = {
      page,
      limit,
    };

    const filters = {
      status,
      proponent_id,
      search,
    };

    if (view === "minimal") {
      return this.projectProposalService.findAllMinimal(filters);
    }

    return this.projectProposalService.findAll(pagination, filters);
  }

  @Get("status-counts")
  @ProjectProposalDocs.getStatusCounts()
  @ResponseMessage("Project status counts retrieved successfully")
  getStatusCounts() {
    return this.projectProposalService.getStatusCounts();
  }

  /**
   * GET /export
   * Export all projects with optional date filters
   */

  @Get("export")
  @ProjectProposalDocs.exportAllProjects()
  @ResponseMessage("Projects exported successfully")
  getExportAllProjects(@Query() filter?: ExportQueryDto) {
    return this.projectProposalService.exportAllProject(filter);
  }

  /**
   * GET /export/:projectId
   * Export single project by ID
   */

  @Get("export/:projectId")
  @ProjectProposalDocs.exportOneProject()
  @ResponseMessage("Project exported successfully")
  getExportOneProject(@Param("projectId") projectId: string) {
    return this.projectProposalService.exportOneProject(projectId);
  }

  /**
   * DELETE /projects/:id
   * Delete a project proposal by ID
   */

  @Delete(":id")
  @ProjectProposalDocs.delete()
  @ResponseMessage("Project deleted successfully")
  deleteProject(@Param("id") id: string) {
    return this.projectProposalService.deleteProject(id);
  }

  /**
   * PATCH /projects/:id/status
   * Update only the status of a project
   */
  @Patch(":id/status")
  @ProjectProposalDocs.updateStatus()
  @ResponseMessage("Project status updated successfully")
  updateStatus(@Param("id") id: string, @Body("status") status: ProjectStatus) {
    return this.projectProposalService.updateStatus(id, status);
  }

  /**
   * PATCH /projects/:id/summary
   * Update project summary (title, budget, sector, proponent_name)
   */
  @Patch(":id/summary")
  @ProjectProposalDocs.updateSummary()
  @ResponseMessage("Project summary updated successfully")
  updateSummary(
    @Param("id") id: string,
    @Body() updateDto: UpdateProjectSummaryDto,
  ) {
    return this.projectProposalService.updateSummary(id, updateDto);
  }
}
