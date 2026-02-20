import { Injectable } from "@nestjs/common";
import { ProjectRepository } from "@/project-proposal/repositories";

@Injectable()
export class ProjectDeletetionService {
  constructor(private projectRepo: ProjectRepository) {}

  async deleteProject(id: string): Promise<void> {
    return await this.projectRepo.delete(id);
  }
}
