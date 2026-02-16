import { Injectable } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";
import { ProjectProposalResponseDto, ProjectDto } from "@/project-proposal/dto";

/**
 * Service for creating placeholder projects.
 * Handles initial project creation with temporary data.
 */
@Injectable()
export class ProjectCreationService {
  constructor(private projectRepo: ProjectRepository) {}

  createProject(data: ProjectDto): Promise<ProjectProposalResponseDto> {
    return this.projectRepo.create(data);
  }
}
