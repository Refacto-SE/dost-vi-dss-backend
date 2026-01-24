import { Injectable } from "@nestjs/common";
import { ProjectFileRepository } from "@/project-proposal/repositories";

/**
 * Service for checking project file requirements.
 * Validates that required documents are present.
 */
@Injectable()
export class ProjectFileValidationService {
  constructor(private fileRepo: ProjectFileRepository) {}

  /**
   * Check if project has both required files (TNA and Project Proposal)
   */
  async hasRequiredFiles(projectId: string): Promise<{
    hasProposal: boolean;
    hasTNA: boolean;
    isComplete: boolean;
  }> {
    const files = await this.fileRepo.findByProjectId(projectId);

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
}
