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
import { ProjectProposalService } from "./project-proposal.service";
import { CreateProjectProposalDto } from "./dto/create-project-proposal.dto";
import { UpdateProjectProposalDto } from "./dto/update-project-proposal.dto";
import { ProjectStatus } from "src/generated/prisma/enums";
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';

@Controller("project-proposals")
// @UseGuards(JwtAuthGuard) // Uncomment when auth is ready
export class ProjectProposalController {
  constructor(
    private readonly projectProposalService: ProjectProposalService,
  ) {}

  /**
   * POST /project-proposals
   * Create a new project proposal
   */
  @Post()
  create(@Body() createDto: CreateProjectProposalDto) {
    return this.projectProposalService.create(createDto);
  }

  /**
   * GET /project-proposals
   * Get all project proposals with optional filters
   * Query params: status, proponent_id
   */
  @Get()
  findAll(
    @Query("status") status?: ProjectStatus,
    @Query("proponent_id") proponent_id?: string,
  ) {
    return this.projectProposalService.findAll({ status, proponent_id });
  }

  /**
   * GET /project-proposals/:id
   * Get a single project proposal by ID
   */
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.projectProposalService.findOne(id);
  }

  /**
   * GET /project-proposals/:id/structured-data
   * Get structured data for ML inference (used by Evaluation Module)
   */
  @Get(":id/structured-data")
  getStructuredData(@Param("id") id: string) {
    return this.projectProposalService.getStructuredData(id);
  }

  /**
   * PATCH /project-proposals/:id
   * Update a project proposal
   */
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdateProjectProposalDto) {
    return this.projectProposalService.update(id, updateDto);
  }

  /**
   * PATCH /project-proposals/:id/status
   * Update only the status of a project
   */
  @Patch(":id/status")
  updateStatus(@Param("id") id: string, @Body("status") status: ProjectStatus) {
    return this.projectProposalService.updateStatus(id, status);
  }

  /**
   * POST /project-proposals/:id/sections
   * Add sections to a project
   */
  @Post(":id/sections")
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
  checkRequiredFiles(@Param("id") id: string) {
    return this.projectProposalService.hasRequiredFiles(id);
  }

  /**
   * GET /project-proposals/:id/files/:documentType
   * Get specific document file (TNA or PROJECT_PROPOSAL)
   */
  @Get(":id/files/:documentType")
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
  // @Roles('ADMIN')
  // @UseGuards(RolesGuard)
  remove(@Param("id") id: string) {
    return this.projectProposalService.remove(id);
  }
}
