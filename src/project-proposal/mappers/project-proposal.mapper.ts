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
      ...(updateDto.proponent_id && { proponent_id: updateDto.proponent_id }),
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
    };
  }
}
