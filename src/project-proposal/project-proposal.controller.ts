import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  // UseGuards,
} from "@nestjs/common";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { CreateProjectProposalDto } from "@/project-proposal/dto/create-project-proposal.dto";
import { UpdateProjectProposalDto } from "@/project-proposal/dto/update-project-proposal.dto";
import { ProjectStatus } from "@/generated/prisma/enums";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { FilterProjectProposalDto } from "@/project-proposal/dto/filter-project-proposal.dto";
import { SearchProjectProposalDto } from "@/project-proposal/dto/search-project-proposal.dto";
import { ProjectProposalDocs } from "@/project-proposal/docs/project-proposal.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("projects")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "project-proposals", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class ProjectProposalController {
  constructor(
    private readonly projectProposalService: ProjectProposalService,
  ) {}

  /**
   * POST /project-proposals
   * Create a new project proposal
   */
  @Post()
  @ProjectProposalDocs.create()
  @ResponseMessage("Project proposal created successfully")
  create(@Body() createDto: CreateProjectProposalDto) {
    return this.projectProposalService.create(createDto);
  }

  /**
   * GET /project-proposals
   * Get all project proposals with optional filters
   * Query params: status, proponent_id
   */
  @Get()
  @ProjectProposalDocs.findAll()
  @ResponseMessage("Project proposals retrieved successfully")
  findAll(
    @Query("status") status?: ProjectStatus,
    @Query("proponent_id") proponent_id?: string,
  ) {
    return this.projectProposalService.findAll({ status, proponent_id });
  }

  /**
   * GET /project-proposals/search?query=searchTerm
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
   * GET /project-proposals/filter
   * Get project proposals by filter parameters
   * Query params: date range, sectors, success rate range
   */

  @Get("filter")
  @ProjectProposalDocs.filter()
  @ResponseMessage("Filtered projects retrieved successfully")
  filterProjects(@Query() filter: FilterProjectProposalDto) {
    return this.projectProposalService.filterProjects(filter);
  }

  /**
   * GET /project-proposals/:id
   * Get a single project proposal by ID
   */
  @Get(":id")
  @ProjectProposalDocs.findOne()
  @ResponseMessage("Project proposal retrieved successfully")
  findOne(@Param("id") id: string) {
    return this.projectProposalService.findOne(id);
  }

  /**
   * PATCH /project-proposals/:id
   * Update a project proposal
   */
  @Patch(":id")
  @ProjectProposalDocs.update()
  @ResponseMessage("Project proposal updated successfully")
  update(@Param("id") id: string, @Body() updateDto: UpdateProjectProposalDto) {
    return this.projectProposalService.update(id, updateDto);
  }

  /**
   * PATCH /project-proposals/:id/status
   * Update only the status of a project
   */
  @Patch(":id/status")
  @ProjectProposalDocs.updateStatus()
  @ResponseMessage("Project status updated successfully")
  updateStatus(@Param("id") id: string, @Body("status") status: ProjectStatus) {
    return this.projectProposalService.updateStatus(id, status);
  }

  /**
   * POST /project-proposals/:id/sections
   * Add sections to a project
   */
  @Post(":id/sections")
  @ProjectProposalDocs.addSections()
  @ResponseMessage("Sections added to project successfully")
  addSections(
    @Param("id") id: string,
    @Body("section_ids") section_ids: string[],
  ) {
    return this.projectProposalService.addSections(id, section_ids);
  }

  /**
   * GET /project-proposals/:id/files/status
   * Check if project has both required files
   */
  @Get(":id/files/status")
  @ProjectProposalDocs.checkFilesStatus()
  checkRequiredFiles(@Param("id") id: string) {
    return this.projectProposalService.hasRequiredFiles(id);
  }

  /**
   * GET /project-proposals/:id/files/:documentType
   * Get specific document file (TNA or PROJECT_PROPOSAL)
   */
  @Get(":id/files/:documentType")
  @ProjectProposalDocs.getProjectFile()
  getProjectFile(
    @Param("id") id: string,
    @Param("documentType") documentType: "PROJECT_PROPOSAL" | "TNA",
  ) {
    return this.projectProposalService.getProjectFile(id, documentType);
  }

  /**
   * DELETE /project-proposals/:id
   * Delete a project proposal
   */
  @Delete(":id")
  @Roles("ADMIN")
  // @UseGuards(RolesGuard)
  @ProjectProposalDocs.remove()
  remove(@Param("id") id: string) {
    return this.projectProposalService.remove(id);
  }
}
