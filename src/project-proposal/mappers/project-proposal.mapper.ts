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
      ...(updateDto.repayment_rate !== undefined && {
        repayment_rate: updateDto.repayment_rate,
      }),
      ...(updateDto.budget !== undefined && {
        budget: String(updateDto.budget),
      }),
      ...(updateDto.sector && { sector: updateDto.sector }),
    };
  }
}
