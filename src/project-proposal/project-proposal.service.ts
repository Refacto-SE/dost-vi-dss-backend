import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateProjectProposalDto } from "./dto/create-project-proposal.dto";
import { UpdateProjectProposalDto } from "./dto/update-project-proposal.dto";
import { ProjectProposalResponseDto } from "./dto/project-proposal-response.dto";
import { ProjectStatus } from "src/generated/prisma/enums";

@Injectable()
export class ProjectProposalService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new project proposal
   */
  async create(
    createDto: CreateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    try {
      // Verify proponent exists
      const proponentExists = await this.prisma.proponent.findUnique({
        where: { id: createDto.proponent_id },
      });

      if (!proponentExists) {
        throw new BadRequestException(
          `Proponent with ID ${createDto.proponent_id} not found`,
        );
      }

      const project = await this.prisma.project.create({
        data: {
          proponent_id: createDto.proponent_id,
          project_title: createDto.project_title,
          status: createDto.status || ProjectStatus.INPROGRESS,
          prediction_summary: createDto.prediction_summary,
          overall_success_score: createDto.overall_success_score!,
          budget: createDto.budget!,
          duration_months: createDto.duration_months!,
          sector: createDto.sector,
        },
        include: {
          proponent: true,
        },
      });

      return new ProjectProposalResponseDto(project);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException("Failed to create project proposal");
    }
  }

  /**
   * Get all project proposals with optional filtering
   */
  async findAll(filters?: {
    status?: ProjectStatus;
    proponent_id?: string;
  }): Promise<ProjectProposalResponseDto[]> {
    const projects = await this.prisma.project.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.proponent_id && { proponent_id: filters.proponent_id }),
      },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
          },
        },
        project_files: {
          select: {
            id: true,
            filename: true,
            file_type: true,
            document_type: true,
            uploaded_at: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    });

    return projects.map((project) => new ProjectProposalResponseDto(project));
  }

  /**
   * Get a single project proposal by ID
   */
  async findOne(id: string): Promise<ProjectProposalResponseDto> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
          },
        },
        project_files: {
          select: {
            id: true,
            filename: true,
            file_type: true,
            document_type: true,
            uploaded_at: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    return new ProjectProposalResponseDto(project);
  }

  /**
   * Update a project proposal
   */
  async update(
    id: string,
    updateDto: UpdateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    // Check if project exists
    await this.findOne(id);

    try {
      const updatedProject = await this.prisma.project.update({
        where: { id },
        data: {
          ...(updateDto.project_title && {
            project_title: updateDto.project_title,
          }),
          ...(updateDto.status && { status: updateDto.status }),
          ...(updateDto.prediction_summary !== undefined && {
            prediction_summary: updateDto.prediction_summary,
          }),
          ...(updateDto.overall_success_score !== undefined && {
            overall_success_score: updateDto.overall_success_score,
          }),
          ...(updateDto.budget !== undefined && { budget: updateDto.budget }),
          ...(updateDto.duration_months !== undefined && {
            duration_months: updateDto.duration_months,
          }),
          ...(updateDto.sector && { sector: updateDto.sector }),
        },
        include: {
          proponent: true,
          project_files: {
            select: {
              id: true,
              filename: true,
              file_type: true,
              document_type: true,
              uploaded_at: true,
            },
          },
        },
      });

      return new ProjectProposalResponseDto(updatedProject);
    } catch {
      throw new BadRequestException("Failed to update project proposal");
    }
  }

  /**
   * Delete a project proposal
   */
  async remove(id: string): Promise<{ message: string }> {
    // Check if project exists
    await this.findOne(id);

    try {
      await this.prisma.project.delete({
        where: { id },
      });

      return { message: `Project with ID ${id} successfully deleted` };
    } catch {
      throw new BadRequestException("Failed to delete project proposal");
    }
  }

  /**
   * Get structured data for a project (used by Evaluation Module)
   * Returns all the data needed for ML inference
   */
  async getStructuredData(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
          },
        },
        project_files: true,
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    // Return structured data format expected by ML service
    return {
      projectId: project.id,
      project_title: project.project_title,
      status: project.status,
      created_at: project.created_at,
      prediction_summary: project.prediction_summary,
      budget: project.budget,
      duration_months: project.duration_months,
      sector: project.sector,
      proponent: {
        id: project.proponent.id,
        name: project.proponent.name,
        email: project.proponent.email,
        address: project.proponent.address,
        contact_number: project.proponent.contact_number,
      },
      sections: project.project_sections.map((ps) => ({
        project_section_id: ps.id,
        section_id: ps.section.id,
        section_name: ps.section.name,
        section_description: ps.section.description,
      })),
      files: project.project_files.map((file) => ({
        id: file.id,
        filename: file.filename,
        file_type: file.file_type,
        storage_path: file.storage_path,
        uploaded_at: file.uploaded_at,
      })),
    };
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
   * Add sections to a project
   */
  async addSections(projectId: string, sectionIds: string[]): Promise<void> {
    await this.findOne(projectId);

    // Create project_section entries
    const projectSections = sectionIds.map((sectionId) => ({
      project_id: projectId,
      section_id: sectionId,
      created_at: new Date().toISOString(),
    }));

    await this.prisma.project_Section.createMany({
      data: projectSections,
      skipDuplicates: true,
    });
  }

  /**
   * Check if project has both required files (TNA and Project Proposal)
   */
  async hasRequiredFiles(projectId: string): Promise<{
    hasProposal: boolean;
    hasTNA: boolean;
    isComplete: boolean;
  }> {
    const files = await this.prisma.project_File.findMany({
      where: { project_id: projectId },
      select: { document_type: true },
    });

    const hasProposal = files.some(
      (f) => f.document_type === "PROJECT_PROPOSAL",
    );
    const hasTNA = files.some((f) => f.document_type === "TNA");

    return {
      hasProposal,
      hasTNA,
      isComplete: hasProposal && hasTNA,
    };
  }

  /**
   * Get project files by document type
   */
  async getProjectFile(
    projectId: string,
    documentType: "PROJECT_PROPOSAL" | "TNA",
  ) {
    const file = await this.prisma.project_File.findFirst({
      where: {
        project_id: projectId,
        document_type: documentType,
      },
    });

    if (!file) {
      throw new NotFoundException(
        `${documentType} file not found for project ${projectId}`,
      );
    }

    return file;
  }
}
