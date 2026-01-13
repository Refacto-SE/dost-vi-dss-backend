import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ProjectProposalService } from "../../project-proposal/project-proposal.service";

/**
 * Pure validation logic for evaluation prerequisites.
 * Throws specific exceptions if validation fails.
 */
@Injectable()
export class EvaluationPrerequisitesValidator {
  constructor(
    private prisma: PrismaService,
    private projectService: ProjectProposalService,
  ) {}

  /**
   * Validates that evaluator exists
   */
  async validateEvaluatorExists(evaluatorId: string): Promise<void> {
    const evaluator = await this.prisma.user.findUnique({
      where: { id: evaluatorId },
    });

    if (!evaluator) {
      throw new NotFoundException(`Evaluator with ID ${evaluatorId} not found`);
    }
  }

  /**
   * Validates that project exists and has required files
   */
  async validateProjectAndFiles(projectId: string): Promise<void> {
    // Project existence is implicitly checked when fetching files
    const filesStatus = await this.projectService.hasRequiredFiles(projectId);

    if (!filesStatus.isComplete) {
      const missing: string[] = [];
      if (!filesStatus.hasProposal) missing.push("Project Proposal");
      if (!filesStatus.hasTNA) missing.push("TNA");

      throw new BadRequestException(
        `Cannot evaluate project. Missing files: ${missing.join(", ")}`,
      );
    }
  }

  /**
   * Validates that project sections exist for given section IDs
   */
  async validateProjectSectionsExist(
    projectId: string,
    sectionIds: string[],
  ): Promise<Map<string, string>> {
    // Map: section_id → project_section_id
    const projectSections = await this.prisma.project_Section.findMany({
      where: {
        project_id: projectId,
        section_id: { in: sectionIds },
      },
      select: { id: true, section_id: true },
    });

    const sectionMap = new Map(
      projectSections.map((ps) => [ps.section_id, ps.id]),
    );

    // Check if all sections were found
    const missingIds: string[] = sectionIds.filter((id) => !sectionMap.has(id));
    if (missingIds.length > 0) {
      throw new BadRequestException(
        `Project sections not found for sections: ${missingIds.join(", ")}. Please create sections first or ensure they exist.`,
      );
    }

    return sectionMap;
  }
}
