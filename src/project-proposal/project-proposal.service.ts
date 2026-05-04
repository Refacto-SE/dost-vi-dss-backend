import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ProjectProposalResponseDto,
  UpdateProjectProposalDto,
  ProjectDto,
  ProjectMinimalDto,
  ProjectListDto,
  ProjectSummaryResponseDto,
  UpdateProjectSummaryDto,
  StatusCountsDto,
  UpdateProjectStatusDto,
} from "@/project-proposal/dto";
import { ProjectStatus } from "@/generated/prisma/enums";
import { ProjectRepository } from "@/project-proposal/repositories";
import { TrainingDataRepository } from "@/evaluation/repositories";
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
import {
  ExportQueryDto,
  ExportAllProjectDto,
  ExportOneProjectDto,
} from "@/project-proposal/dto";
import { PrismaService } from "@/prisma/prisma.service";

/**
 * Orchestrator for project proposal operations.
 * Coordinates CRUD operations and delegates to specialized services.
 */
@Injectable()
export class ProjectProposalService {
  constructor(
    private projectRepo: ProjectRepository,
    private trainingDataRepo: TrainingDataRepository,
    private prisma: PrismaService,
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
      search?: string;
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
        status_label: project.meta_evaluation?.status_label ?? null,
        last_updated: project.updated_at,
        status: project.status,
      })),
      meta,
    };
  }
  /**
   * Get status counts for all projects
   * Returns an object with status as key and count as value, e.g.: {"INPROGRESS":5,"GRADUATED":0,"TERMINATED":1,"WITHDRAWN":0}
   */
  async getStatusCounts(): Promise<StatusCountsDto> {
    const counts = await this.projectRepo.getStatusCounts();
    const defaultCounts: StatusCountsDto = {
      INPROGRESS: 0,
      GRADUATED: 0,
      TERMINATED: 0,
      WITHDRAWN: 0,
    };

    return counts.reduce((acc, { status, _count }) => {
      acc[status] = _count.status;
      return acc;
    }, defaultCounts);
  }

  /**
   * Get all projects in minimal format (for dropdowns/lists)
   * Returns only: id, project_title, proponent_name, created_at (latest 5)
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
    updateStatusDto: UpdateProjectStatusDto,
  ): Promise<ProjectProposalResponseDto> {
    const terminalStatuses: ProjectStatus[] = [
      ProjectStatus.GRADUATED,
      ProjectStatus.TERMINATED,
      ProjectStatus.WITHDRAWN,
    ];
    const { status, repayment_rate } = updateStatusDto;

    if (terminalStatuses.includes(status) && repayment_rate == null) {
      throw new BadRequestException(
        "Repayment rate is required when updating status to either GRADUATED, TERMINATED, or WITHDRAWN",
      );
    }

    const normalizedRepaymentRate =
      status === ProjectStatus.INPROGRESS ? null : repayment_rate;

    const existingTrainingData =
      await this.trainingDataRepo.findByProjectId(projectId);

    if (!existingTrainingData && terminalStatuses.includes(status)) {
      // Allow legacy projects without training data to be updated without crashing
      // A proper logger would be used here, but we will just silently skip
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedProject = await this.projectRepo.update(
        projectId,
        {
          status,
          repayment_rate: normalizedRepaymentRate,
        },
        tx,
      );

      if (existingTrainingData) {
        await this.trainingDataRepo.updateOutcomeSnapshot(
          projectId,
          {
            project_status_snapshot: status,
            repayment_rate_snapshot: normalizedRepaymentRate ?? null,
          },
          tx,
        );
      }

      return updatedProject;
    });
  }

  async deleteProject(id: string): Promise<void> {
    await this.validator.validateProjectExists(id);
    return this.projectRepo.delete(id);
  }

  /**
   * Export all projects with optional date filters
   */
  async exportAllProject(
    filter?: ExportQueryDto,
  ): Promise<ExportAllProjectDto[]> {
    const projects = await this.projectRepo.exportAllProject(filter);

    const transformProjects = projects.map((project) => {
      const meta = project.meta_evaluation!;

      return {
        project_title: project.project_title,
        company_name: project.proponent.name,
        sector: project.sector,
        budget: project.budget,
        success_score: meta.overall_success_rate,
        status_label: meta.status_label,
        evaluated_at: meta.evaluated_at.toISOString(),
        project_status: project.status,
      };
    });

    return transformProjects;
  }

  /**
   * Export single project by ID
   */
  async exportOneProject(projectId: string): Promise<ExportOneProjectDto> {
    await this.validator.validateProjectExists(projectId);

    const [project, sections, recommendations] = await Promise.all([
      this.projectRepo.exportProjectBase(projectId),
      this.projectRepo.exportProjectSections(projectId),
      this.projectRepo.exportRecommendations(projectId),
    ]);

    if (!project?.meta_evaluation) {
      throw new NotFoundException(
        `Meta evaluation not found for project ${projectId}`,
      );
    }

    const meta = project.meta_evaluation;

    if (!meta.analysis_summary) {
      throw new NotFoundException(
        `Analysis summary not found for project ${projectId}`,
      );
    }

    const analysisSummary = meta.analysis_summary;

    return {
      project_title: project.project_title,
      company_name: project.proponent.name,
      sector: project.sector,
      budget: project.budget,
      project_status: project.status,
      success_score: meta.overall_success_rate,
      confidence_score: meta.overall_confidence,
      status_label: meta.status_label,
      evaluated_at: meta.evaluated_at.toISOString(),
      analysis_summary: analysisSummary,
      section_factors: sections.flatMap((section) =>
        section.evaluations.map((evaluation) => ({
          factor_name: section.section.name,
          success_label: evaluation.success_label,
        })),
      ),
      recommendations,
    };
  }
}
