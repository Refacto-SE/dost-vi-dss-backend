import { UpdateProjectProposalDto } from "@/project-proposal/dto/update-project-proposal.dto";

/**
 * Mapper for project proposal data transformations.
 * Handles pure data transformations without business logic.
 */
export class ProjectProposalMapper {
  /**
   * Map UpdateProjectProposalDto to Prisma update data
   */
  static toUpdateData(updateDto: UpdateProjectProposalDto) {
    return {
      ...(updateDto.project_title && {
        project_title: updateDto.project_title,
      }),
      ...(updateDto.status && { status: updateDto.status }),
      ...(updateDto.budget !== undefined && {
        budget: String(updateDto.budget),
      }),
      ...(updateDto.duration !== undefined && {
        duration: updateDto.duration,
      }),
      ...(updateDto.sector && { sector: updateDto.sector }),
    };
  }
}
