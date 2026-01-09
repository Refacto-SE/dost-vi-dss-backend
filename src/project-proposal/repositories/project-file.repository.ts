import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { DocumentType } from "../../generated/prisma/enums";

/**
 * Repository for Project_File entity database operations.
 * Provides thin wrappers around Prisma queries.
 */
@Injectable()
export class ProjectFileRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Find all files for a project
   */
  async findByProjectId(projectId: string) {
    return this.prisma.project_File.findMany({
      where: { project_id: projectId },
      select: { document_type: true },
    });
  }

  /**
   * Find a specific file by project and document type
   */
  async findByProjectIdAndType(projectId: string, documentType: DocumentType) {
    return this.prisma.project_File.findFirst({
      where: {
        project_id: projectId,
        document_type: documentType,
      },
    });
  }
}
