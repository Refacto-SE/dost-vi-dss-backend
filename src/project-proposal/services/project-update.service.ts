import { Injectable } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";
import { UpdateProjectProposalDto } from "@/project-proposal/dto/update-project-proposal.dto";
import { ProjectProposalResponseDto } from "@/project-proposal/dto/project-proposal-response.dto";
import { UpdateProjectSummaryDto } from "@/project-proposal/dto/update-project-summary.dto";
import { ProjectSummaryResponseDto } from "@/project-proposal/dto/project-summary-response.dto";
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

    return updatedProject;
  }

  /**
   * Update project summary data partially
   */
  async updateSummary(
    id: string,
    updateDto: UpdateProjectSummaryDto,
  ): Promise<ProjectSummaryResponseDto> {
    const updatedSummary = await this.projectRepo.updateSummary(id, updateDto);
    return updatedSummary;
  }
}
