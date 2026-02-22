import { Injectable } from "@nestjs/common";
import {
  ProjectProposalResponseDto,
  UpdateProjectProposalDto,
  SearchProjectProposalDto,
  ProjectDto,
  ProjectMinimalDto,
  ProjectListDto,
  ProjectSummaryResponseDto,
  UpdateProjectSummaryDto,
} from "@/project-proposal/dto";
import { ProjectStatus } from "@/generated/prisma/enums";
import { ProjectRepository } from "@/project-proposal/repositories";
import { ProjectValidator } from "@/project-proposal/validators";
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
} from "@/project-proposal/services";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";

/**
 * Orchestrator for project proposal operations.
 * Coordinates CRUD operations and delegates to specialized services.
 */
@Injectable()
export class ProjectProposalService {
  constructor(
    private projectRepo: ProjectRepository,
    private validator: ProjectValidator,
    private proponentService: ProponentManagementService,
    private updateService: ProjectUpdateService,
    private creationService: ProjectCreationService,
  ) {}

  /**
   * Create a new project
   */
  async create(project: ProjectDto): Promise<ProjectProposalResponseDto> {
    return this.creationService.createProject(project);
  }

  /**
   * Get all projects with optional filtering
   */
  async findAll(
    pagination: PaginationParams,
    filters?: {
      status?: ProjectStatus;
      proponent_id?: string;
    },
  ): Promise<PaginatedResponseDto<ProjectListDto>> {
    const { data, meta } = await this.projectRepo.findManyList(
      pagination,
      filters,
    );

    return {
      data: data.map((project) => ({
        id: project.id,
        project_title: project.project_title,
        proponent_name: project.proponent.name,
        sector: project.sector,
        budget: project.budget,
        overall_success_rate:
          project.meta_evaluation?.overall_success_rate ?? null,
        last_updated: project.updated_at,
        status: project.status,
      })),
      meta,
    };
  }

  /**
   * Get all projects in minimal format (for dropdowns/lists)
   * Returns only: id, project_title, proponent_name, created_at
   */
  async findAllMinimal(filters?: {
    status?: ProjectStatus;
    proponent_id?: string;
  }): Promise<ProjectMinimalDto[]> {
    const projects = await this.projectRepo.findManyMinimal(filters);
    return projects.map((project) => ({
      id: project.id,
      project_title: project.project_title,
      proponent_name: project.proponent.name,
      created_at: project.created_at,
      overall_success_rate: project.meta_evaluation!.overall_success_rate ?? 0,
      overall_confidence: project.meta_evaluation!.overall_confidence ?? 0,
      sector: project.sector,
    }));
  }

  /**
   * Update a project
   */
  async update(
    id: string,
    updateDto: UpdateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    await this.validator.validateProjectExists(id);
    return this.updateService.updateProject(id, updateDto);
  }

  /**
   * Update project summary data partially (US-33a)
   */
  async updateSummary(
    id: string,
    updateDto: UpdateProjectSummaryDto,
  ): Promise<ProjectSummaryResponseDto> {
    await this.validator.validateProjectExists(id);
    return this.updateService.updateSummary(id, updateDto);
  }

  /**
   * Update project status (helper method for workflow)
   */
  async updateStatus(
    projectId: string,
    status: ProjectStatus,
  ): Promise<ProjectProposalResponseDto> {
    return this.update(projectId, { status });
  }

  /**
   * Search projects by key term
   */
  async searchProjects(search?: SearchProjectProposalDto) {
    return this.projectRepo.searchProjects(search ?? {});
  }

  async deleteProject(id: string): Promise<void> {
    await this.validator.validateProjectExists(id);
    return this.projectRepo.delete(id);
  }
}
