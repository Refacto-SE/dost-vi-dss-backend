import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * Repository for Project_Section entity database operations.
 * Provides thin wrappers around Prisma queries.
 */
@Injectable()
export class ProjectSectionRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Create multiple project sections
   */
  async createMany(projectId: string, sectionIds: string[]): Promise<void> {
    const projectSections = sectionIds.map((sectionId) => ({
      project_id: projectId,
      section_id: sectionId,
      created_at: new Date().toISOString(),
    }));

    await this.prisma.project_Section.createMany({
      data: projectSections,
      skipDuplicates: true,
    });
  }
}
