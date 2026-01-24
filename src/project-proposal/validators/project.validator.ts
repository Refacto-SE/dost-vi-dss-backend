import { Injectable, NotFoundException } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";

/**
 * Validator for project-related prerequisites.
 * Ensures data integrity and existence checks.
 */
@Injectable()
export class ProjectValidator {
  constructor(private projectRepo: ProjectRepository) {}

  /**
   * Validate that a project exists
   * @throws NotFoundException if project not found
   */
  async validateProjectExists(projectId: string): Promise<void> {
    const project = await this.projectRepo.findById(projectId);

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }
  }
}
