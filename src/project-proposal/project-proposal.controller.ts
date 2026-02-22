import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Query,
  Delete,
} from "@nestjs/common";
import {
  SearchProjectProposalDto,
  UpdateProjectSummaryDto,
} from "@/project-proposal/dto";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { ProjectProposalDocs } from "@/project-proposal/docs/project-proposal.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { PaginationParams } from "@/common/dto/pagination.dto";

@ApiTags("projects")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "projects", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class ProjectProposalController {
  constructor(
    private readonly projectProposalService: ProjectProposalService,
  ) {}

  /**
   * GET /projects
   * Get all project proposals with optional filters
   * Query params: status, proponent_id, view
   *
   * View options:
   * - default: Full project data with proponent and sections
   * - minimal: Only id, title, proponent_name, created_at (for dropdowns)
   */
  @Get()
  @ProjectProposalDocs.findAll()
  @ResponseMessage("Project proposals retrieved successfully")
  findAll(
    @Query("status") status?: ProjectStatus,
    @Query("proponent_id") proponent_id?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("view") view?: string,
  ) {
    const pagination: PaginationParams = {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
    };

    const filters = { status, proponent_id };

    if (view === "minimal") {
      return this.projectProposalService.findAllMinimal(filters);
    }

    return this.projectProposalService.findAll(pagination, filters);
  }

  /**
   * GET /projects/search?query=searchTerm
   * Get a project proposals by search term
   * Query params: project name, sector, date
   */
  @Get("search")
  @ProjectProposalDocs.search()
  @ResponseMessage("Search results retrieved successfully")
  searchProjects(@Query() search?: SearchProjectProposalDto) {
    return this.projectProposalService.searchProjects(search);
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
