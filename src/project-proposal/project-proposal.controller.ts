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
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectStatus } from "@/generated/prisma/enums";
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from "@/auth/decorator/roles.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { FilterProjectProposalDto } from "./dto/filter-project-proposal.dto";

@ApiTags("projects")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "project-proposals", version: "1" })
// @UseGuards(JwtAuthGuard) // Uncomment when auth is ready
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
  @ApiOperation({
    summary: "Create project proposal",
    description:
      "Create a new project proposal. Most fields will be auto-extracted from uploaded documents by ML service. Status is automatically set to INPROGRESS.",
  })
  @ApiResponse({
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
  })
  @ApiResponse({
    status: 400,
    description: "Invalid input data - validation failed",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  create(@Body() createDto: CreateProjectProposalDto) {
    return this.projectProposalService.create(createDto);
  }

  /**
   * GET /project-proposals
   * Get all project proposals with optional filters
   * Query params: status, proponent_id
   */
  @Get()
  @ApiOperation({
    summary: "List all projects",
    description:
      "Get all project proposals with optional filtering by status or proponent. Returns array of projects with basic information.",
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ProjectStatus,
    description: "Filter by project status",
    example: "INPROGRESS",
  })
  @ApiQuery({
    name: "proponent_id",
    required: false,
    type: String,
    description: "Filter by proponent UUID",
    example: "770e8400-e29b-41d4-a716-446655440002",
  })
  @ApiResponse({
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
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  searchProjects(@Query("search") search?: string) {
    return this.projectProposalService.searchProjects(search);
  }

  /**
   * GET /project-proposals/filter
   * Get project proposals by filter parameters
   * Query params: date range, sectors, success rate range
   */
  @Get("filter")
  filterProjects(@Query() filter: FilterProjectProposalDto) {
    return this.projectProposalService.filterProjects(filter);
  }

  /**
   * GET /project-proposals/:id
   * Get a single project proposal by ID
   */
  @Get(":id")
  @ApiOperation({
    summary: "Get project by ID",
    description:
      "Get detailed information for a specific project including proponent, sections, and uploaded files",
  })
  @ApiResponse({
    status: 200,
    description: "Project retrieved successfully",
    type: ProjectProposalResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: "Project not found",
    schema: {
      example: {
        statusCode: 404,
        message:
          "Project with ID 550e8400-e29b-41d4-a716-446655440000 not found",
        error: "Not Found",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  findOne(@Param("id") id: string) {
    return this.projectProposalService.findOne(id);
  }

  /**
   * PATCH /project-proposals/:id
   * Update a project proposal
   */
  @Patch(":id")
  @ApiOperation({
    summary: "Update project proposal",
    description: "Update project fields such as title, status, or budget",
  })
  @ApiResponse({
    status: 200,
    description: "Project updated successfully",
    type: ProjectProposalResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: "Project not found",
    schema: {
      example: {
        statusCode: 404,
        message:
          "Project with ID 550e8400-e29b-41d4-a716-446655440000 not found",
        error: "Not Found",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  update(@Param("id") id: string, @Body() updateDto: UpdateProjectProposalDto) {
    return this.projectProposalService.update(id, updateDto);
  }

  /**
   * PATCH /project-proposals/:id/status
   * Update only the status of a project
   */
  @Patch(":id/status")
  @ApiOperation({
    summary: "Update project status",
    description:
      "Update only the project status (INPROGRESS, TERMINATED, etc.)",
  })
  @ApiResponse({
    status: 200,
    description: "Status updated successfully",
    type: ProjectProposalResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: "Project not found",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  updateStatus(@Param("id") id: string, @Body("status") status: ProjectStatus) {
    return this.projectProposalService.updateStatus(id, status);
  }

  /**
   * POST /project-proposals/:id/sections
   * Add sections to a project
   */
  @Post(":id/sections")
  @ApiOperation({
    summary: "Assign evaluation sections",
    description:
      "Add one or more section IDs to the project. Duplicates are skipped.",
  })
  @ApiResponse({
    status: 200,
    description: "Sections added (duplicates ignored). Empty response body.",
  })
  @ApiResponse({ status: 404, description: "Project not found" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  @ApiOperation({
    summary: "Check required files",
    description:
      "Returns whether both PROJECT_PROPOSAL and TNA files exist for the project",
  })
  @ApiResponse({
    status: 200,
    description: "File status returned",
    schema: {
      example: {
        hasProposal: true,
        hasTNA: false,
        isComplete: false,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  checkRequiredFiles(@Param("id") id: string) {
    return this.projectProposalService.hasRequiredFiles(id);
  }

  /**
   * GET /project-proposals/:id/files/:documentType
   * Get specific document file (TNA or PROJECT_PROPOSAL)
   */
  @Get(":id/files/:documentType")
  @ApiOperation({
    summary: "Get project file metadata",
    description:
      "Fetch a specific file record by document type (PROJECT_PROPOSAL or TNA)",
  })
  @ApiResponse({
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
  })
  @ApiResponse({ status: 404, description: "File not found for project" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  @ApiOperation({
    summary: "Delete project",
    description: "Delete a project proposal (ADMIN only)",
  })
  @ApiResponse({
    status: 200,
    description: "Project deleted",
    schema: {
      example: {
        message:
          "Project with ID 550e8400-e29b-41d4-a716-446655440000 successfully deleted",
      },
    },
  })
  @ApiResponse({ status: 404, description: "Project not found" })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  remove(@Param("id") id: string) {
    return this.projectProposalService.remove(id);
  }
}
