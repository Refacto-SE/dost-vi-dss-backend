import { Injectable } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";
import { ProjectStatus } from "@/generated/prisma/enums";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";

/**
 * Service for creating placeholder projects.
 * Handles initial project creation with temporary data.
 */
@Injectable()
export class ProjectCreationService {
  constructor(private projectRepo: ProjectRepository) {}

  /**
   * Create a new project with placeholder proponent
   * All data will be filled after ML extraction
   */
  async createPlaceholderProject(
    placeholderProponentId: string,
  ): Promise<ProjectProposalResponseDto> {
    const project = await this.projectRepo.create({
      proponent_id: placeholderProponentId,
      project_title: "Pending Extraction",
      status: ProjectStatus.INPROGRESS,
      budget: 0,
      duration_months: 0,
      overall_success_score: 0,
    });

    const dto = project as ProjectProposalResponseDto;
    return dto;
  }
}
