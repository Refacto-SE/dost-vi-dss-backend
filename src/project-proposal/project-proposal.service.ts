import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { CreateProjectProposalDto } from "@/project-proposal/dto/create-project-proposal.dto";
import { UpdateProjectProposalDto } from "@/project-proposal/dto/update-project-proposal.dto";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectStatus, DocumentType } from "@/generated/prisma/enums";
import {
  ProjectRepository,
  ProjectSectionRepository,
  ProjectFileRepository,
} from "@/project-proposal/repositories";
import { ProjectValidator } from "@/project-proposal/validators";
import {
  ProjectCreationService,
  ProponentManagementService,
  ProjectUpdateService,
  ProjectFileValidationService,
} from "@/project-proposal/services";
import { FilterProjectProposalDto } from "@/project-proposal/dto/filter-project-proposal.dto";
import { SearchProjectProposalDto } from "@/project-proposal/dto/search-project-proposal.dto";

/**
 * Orchestrator for project proposal operations.
 * Coordinates CRUD operations and delegates to specialized services.
 */
@Injectable()
export class ProjectProposalService {
  constructor(
    private prisma: PrismaService,
    private projectRepo: ProjectRepository,
    private projectSectionRepo: ProjectSectionRepository,
    private fileRepo: ProjectFileRepository,
    private validator: ProjectValidator,
    private creationService: ProjectCreationService,
    private proponentService: ProponentManagementService,
    private updateService: ProjectUpdateService,
    private fileValidationService: ProjectFileValidationService,
  ) {}

  /**
   * Create a new project proposal (anonymous - before files uploaded)
   * Proponent and metadata will be filled after ML extraction
   */
  async create(
    _createDto: CreateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    return await this.prisma.$transaction(async (tx) => {
      // Create placeholder proponent
      const placeholderProponent = await tx.proponent.create({
        data: {
          name: "Pending Extraction",
          email: "pending@extraction.temp",
          address: "Pending Extraction",
          contact_number: "Pending",
        },
      });

      // Create project with placeholder
      const project = await tx.project.create({
        data: {
          proponent_id: placeholderProponent.id,
          project_title: "Pending Extraction",
          status: "INPROGRESS",
          budget: 0,
          duration_months: 0,
          overall_success_score: 0,
        },
        include: {
          proponent: true,
        },
      });

      const dto = project as ProjectProposalResponseDto;
      return dto;
    });
  }

  /**
   * Get all project proposals with optional filtering
   */
  async findAll(filters?: {
    status?: ProjectStatus;
    proponent_id?: string;
  }): Promise<ProjectProposalResponseDto[]> {
    const projects = await this.projectRepo.findMany(filters);
    return projects.map((project) => project as ProjectProposalResponseDto);
  }

  /**
   * Get a single project proposal by ID
   */
  async findOne(id: string): Promise<ProjectProposalResponseDto> {
    const project = await this.projectRepo.findById(id);

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    const dto = project as ProjectProposalResponseDto;
    return dto;
  }

  /**
   * Update a project proposal
   */
  async update(
    id: string,
    updateDto: UpdateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    await this.validator.validateProjectExists(id);
    return this.updateService.updateProject(id, updateDto);
  }

  /**
   * Delete a project proposal
   */
  async remove(id: string): Promise<{ message: string }> {
    await this.validator.validateProjectExists(id);
    await this.projectRepo.delete(id);
    return { message: `Project with ID ${id} successfully deleted` };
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
   * Update project with extracted data from ML Service
   * Creates/updates proponent and updates project metadata
   */
  async updateWithExtractedData(
    projectId: string,
    extractedProponent: {
      name: string;
      email: string;
      contact_number: string;
      address: string;
    },
    metadata: {
      project_title: string;
      budget: number | null;
      duration_months: number | null;
      sector: string | null;
      overall_success_score: number;
      prediction_summary: string;
    },
  ): Promise<ProjectProposalResponseDto> {
    const proponent =
      await this.proponentService.findOrCreateProponent(extractedProponent);

    return this.update(projectId, {
      proponent_id: proponent.id,
      project_title: metadata.project_title,
      budget: metadata.budget!,
      duration_months: metadata.duration_months!,
      sector: metadata.sector!,
      overall_success_score: metadata.overall_success_score,
      prediction_summary: metadata.prediction_summary,
    });
  }

  /**
   * Add sections to a project
   */
  async addSections(projectId: string, sectionIds: string[]): Promise<void> {
    await this.validator.validateProjectExists(projectId);
    await this.projectSectionRepo.createMany(projectId, sectionIds);
  }

  /**
   * Check if project has both required files (TNA and Project Proposal)
   */
  async hasRequiredFiles(projectId: string): Promise<{
    hasProposal: boolean;
    hasTNA: boolean;
    isComplete: boolean;
  }> {
    return this.fileValidationService.hasRequiredFiles(projectId);
  }

  /**
   * Get project files by document type
   */
  async getProjectFile(projectId: string, documentType: DocumentType) {
    const file = await this.fileRepo.findByProjectIdAndType(
      projectId,
      documentType,
    );

    if (!file) {
      throw new NotFoundException(
        `${documentType} file not found for project ${projectId}`,
      );
    }

    return file;
  }

  /**
   * Search project proposals by key term
   */
  async searchProjects(search?: SearchProjectProposalDto) {
    return this.projectRepo.searchProjects(search ?? {});
  }

  /**
   * Filter project proposals
   */
  async filterProjects(filter?: FilterProjectProposalDto) {
    return this.projectRepo.filterProjects(filter ?? {});
  }
}
