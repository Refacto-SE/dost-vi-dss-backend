import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ProjectStatus } from "../../generated/prisma/enums";

/**
 * Repository for Project entity database operations.
 * Provides thin wrappers around Prisma queries.
 */
@Injectable()
export class ProjectRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new project
   */
  async create(data: {
    proponent_id: string;
    project_title: string;
    status: ProjectStatus;
    budget: number;
    duration_months: number;
    overall_success_score: number;
  }) {
    return this.prisma.project.create({
      data,
      include: {
        proponent: true,
      },
    });
  }

  /**
   * Find all projects with optional filtering
   */
  async findMany(filters?: { status?: ProjectStatus; proponent_id?: string }) {
    return this.prisma.project.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.proponent_id && { proponent_id: filters.proponent_id }),
      },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
          },
        },
        project_files: {
          select: {
            id: true,
            filename: true,
            file_type: true,
            document_type: true,
            uploaded_at: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    });
  }

  /**
   * Find a project by ID with full relations
   */
  async findById(id: string) {
    return this.prisma.project.findUnique({
      where: { id },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
          },
        },
        project_files: {
          select: {
            id: true,
            filename: true,
            file_type: true,
            document_type: true,
            uploaded_at: true,
          },
        },
      },
    });
  }

  /**
   * Update a project
   */
  async update(
    id: string,
    data: {
      proponent_id?: string;
      project_title?: string;
      status?: ProjectStatus;
      prediction_summary?: string | null;
      overall_success_score?: number;
      budget?: number;
      duration_months?: number;
      sector?: string | null;
    },
  ) {
    return this.prisma.project.update({
      where: { id },
      data,
      include: {
        proponent: true,
        project_files: {
          select: {
            id: true,
            filename: true,
            file_type: true,
            document_type: true,
            uploaded_at: true,
          },
        },
      },
    });
  }

  /**
   * Delete a project
   */
  async delete(id: string): Promise<void> {
    await this.prisma.project.delete({
      where: { id },
    });
  }
}
