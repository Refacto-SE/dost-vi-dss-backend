import { Injectable } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";
import { UpdateProjectProposalDto } from "@/project-proposal/dto/update-project-proposal.dto";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { ProjectProposalMapper } from "@/project-proposal/mappers";

/**
 * Service for project update operations.
 * Handles project modifications and metadata updates.
 */
@Injectable()
export class ProjectUpdateService {
  constructor(private projectRepo: ProjectRepository) {}

  /**
   * Update a project with provided data
   */
  async updateProject(
    id: string,
    updateDto: UpdateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    const updateData = ProjectProposalMapper.toUpdateData(updateDto);
    const updatedProject = await this.projectRepo.update(id, updateData);

    const dto = updatedProject as ProjectProposalResponseDto;
    return dto;
  }
}
