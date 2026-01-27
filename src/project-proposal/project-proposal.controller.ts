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
import { SearchProjectProposalDto } from "./dto/search-project-proposal.dto";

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

  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Search by sector",
    example: "Agriculture",
  })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Search by project name",
    example: "Solar",
  })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Search by date",
    example: "2026-01-15",
  })
  @ApiResponse({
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
          proponent: {
            id: "7f6468ba-80b7-47cc-bd7b-a1ad92e98ab8",
            name: "Tech Innovations Inc.",
            address: "123 Innovation Drive, Quezon City, Metro Manila",
            email: "contact@techinnovations.com",
            contact_number: "+63-917-123-4567",
          },
          project_sections: [
            {
              id: "28378bf9-aeff-448c-8f86-492cc609204a",
              project_id: "8e82a6cb-b82d-497e-98d7-3bec4a2e45d8",
              section_id: "550e8400-e29b-41d4-a716-446655440001",
              created_at: "2026-01-15T10:13:16.655Z",
              section: {
                id: "550e8400-e29b-41d4-a716-446655440001",
                name: "Technical Readiness",
                description:
                  "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
              },
            },
          ],
          project_files: [
            {
              id: "9c6f1e4e-3d2b-4f4a-9f4e-2b5d6e7f8g9h",
              filename: "ai_agriculture_proposal.pdf",
              file_type: "PDF",
              document_type: "PROJECT_PROPOSAL",
              uploaded_at: "2026-01-15T10:15:00.000Z",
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
  @Get("search")
  searchProjects(@Query() search?: SearchProjectProposalDto) {
    return this.projectProposalService.searchProjects(search);
  }

  /**
   * GET /project-proposals/filter
   * Get project proposals by filter parameters
   * Query params: date range, sectors, success rate range
   */

  @ApiQuery({
    name: "dateFrom",
    required: false,
    type: String,
    description: "Filter from date (YYYY-MM-DD)",
    example: "2026-01-01",
  })
  @ApiQuery({
    name: "dateTo",
    required: false,
    type: String,
    description: "Filter to date (YYYY-MM-DD)",
    example: "2026-01-31",
  })
  @ApiQuery({
    name: "sector",
    required: false,
    type: String,
    description: "Filter by sector",
    example: "Agriculture",
  })
  @ApiQuery({
    name: "minSuccessRate",
    required: false,
    type: String,
    description: "Minimum success rate (0-100)",
    example: "50",
  })
  @ApiQuery({
    name: "maxSuccessRate",
    required: false,
    type: String,
    description: "Maximum success rate (0-100)",
    example: "90",
  })
  // Query: dateFrom=2026-01-01&dateTo=2026-01-20
  @ApiResponse({
    status: 200,
    description: "Projects retrieved successfully",
    schema: {
      example: [
        [
          {
            id: "4cb5278a-9a4c-4fa4-af19-e990d63283bc",
            proponent_id: "45fa7d7d-11ea-4aa1-a231-320ae563e46c",
            project_title: "Solar-Powered Community Water System",
            status: "GRADUATED",
            created_at: "2026-01-15T10:13:16.669Z",
            prediction_summary:
              "Project shows strong potential with solid technical foundation and adequate financial backing. Recommended for approval with minor adjustments to timeline.",
            overall_success_score: 78.5,
            budget: 6763,
            duration_months: 24,
            sector: "Renewable Energy",
            proponent: {
              id: "45fa7d7d-11ea-4aa1-a231-320ae563e46c",
              name: "Green Energy Solutions Ltd.",
              address: "456 Sustainability Ave, Makati City, Metro Manila",
              email: "info@greenenergy.ph",
              contact_number: "+63-917-987-6543",
            },
            project_sections: [
              {
                id: "af78417e-82e4-4b9f-b864-44f3e0117c71",
                project_id: "4cb5278a-9a4c-4fa4-af19-e990d63283bc",
                section_id: "550e8400-e29b-41d4-a716-446655440001",
                created_at: "2026-01-15T10:13:16.670Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440001",
                  name: "Technical Readiness",
                  description:
                    "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
                },
              },
              {
                id: "1f2bb414-597e-4faa-ae73-a04705622fcf",
                project_id: "4cb5278a-9a4c-4fa4-af19-e990d63283bc",
                section_id: "550e8400-e29b-41d4-a716-446655440002",
                created_at: "2026-01-15T10:13:16.671Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440002",
                  name: "Financial Capacity",
                  description:
                    "Assesses budget adequacy, financial sustainability, and resource allocation efficiency",
                },
              },
              {
                id: "9ae16738-1312-49bb-8e3e-15264b2d4159",
                project_id: "4cb5278a-9a4c-4fa4-af19-e990d63283bc",
                section_id: "550e8400-e29b-41d4-a716-446655440003",
                created_at: "2026-01-15T10:13:16.671Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440003",
                  name: "Organizational Readiness",
                  description:
                    "Reviews organizational structure, team expertise, and management capabilities",
                },
              },
            ],
            project_files: [],
          },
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
            proponent: {
              id: "7f6468ba-80b7-47cc-bd7b-a1ad92e98ab8",
              name: "Tech Innovations Inc.",
              address: "123 Innovation Drive, Quezon City, Metro Manila",
              email: "contact@techinnovations.com",
              contact_number: "+63-917-123-4567",
            },
            project_sections: [
              {
                id: "28378bf9-aeff-448c-8f86-492cc609204a",
                project_id: "8e82a6cb-b82d-497e-98d7-3bec4a2e45d8",
                section_id: "550e8400-e29b-41d4-a716-446655440001",
                created_at: "2026-01-15T10:13:16.655Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440001",
                  name: "Technical Readiness",
                  description:
                    "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
                },
              },
              {
                id: "1eacdf89-8e37-4b84-ab63-1547a5e3eb63",
                project_id: "8e82a6cb-b82d-497e-98d7-3bec4a2e45d8",
                section_id: "550e8400-e29b-41d4-a716-446655440002",
                created_at: "2026-01-15T10:13:16.655Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440002",
                  name: "Financial Capacity",
                  description:
                    "Assesses budget adequacy, financial sustainability, and resource allocation efficiency",
                },
              },
              {
                id: "11e7269b-6cc4-4465-9f1e-97a8da86384c",
                project_id: "8e82a6cb-b82d-497e-98d7-3bec4a2e45d8",
                section_id: "550e8400-e29b-41d4-a716-446655440003",
                created_at: "2026-01-15T10:13:16.655Z",
                section: {
                  id: "550e8400-e29b-41d4-a716-446655440003",
                  name: "Organizational Readiness",
                  description:
                    "Reviews organizational structure, team expertise, and management capabilities",
                },
              },
            ],
            project_files: [],
          },
        ],
      ],
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
