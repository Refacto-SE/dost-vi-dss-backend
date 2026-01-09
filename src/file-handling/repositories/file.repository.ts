import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { DocumentType, FileType } from "../../generated/prisma/enums";

/**
 * Repository for Project_File entity database operations.
 * Provides thin wrappers around Prisma queries.
 */
@Injectable()
export class FileRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new file record
   */
  async create(data: {
    project_id: string;
    uploaded_by_id: string;
    file_type: FileType;
    document_type: DocumentType;
    filename: string;
    storage_path: string;
  }) {
    return this.prisma.project_File.create({
      data,
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Find all files for a project
   */
  async findByProjectId(projectId: string) {
    return this.prisma.project_File.findMany({
      where: { project_id: projectId },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        uploaded_at: "desc",
      },
    });
  }

  /**
   * Find a file by ID
   */
  async findById(fileId: string) {
    return this.prisma.project_File.findUnique({
      where: { id: fileId },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Find a file by project and document type
   */
  async findByProjectAndType(projectId: string, documentType: DocumentType) {
    return this.prisma.project_File.findFirst({
      where: {
        project_id: projectId,
        document_type: documentType,
      },
      include: {
        uploaded_by: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Delete a file record
   */
  async delete(fileId: string): Promise<void> {
    await this.prisma.project_File.delete({
      where: { id: fileId },
    });
  }

  /**
   * Check if project exists
   */
  async projectExists(projectId: string): Promise<boolean> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });
    return !!project;
  }

  /**
   * Check if user exists
   */
  async userExists(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    return !!user;
  }
}
