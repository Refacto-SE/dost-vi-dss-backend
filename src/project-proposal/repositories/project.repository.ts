import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import { SearchProjectProposalDto } from "@/project-proposal/dto/search-project-proposal.dto";
import { FilterProjectProposalDto } from "@/project-proposal/dto/filter-project-proposal.dto";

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

  /**
   * Search project by name, sector, date
   */
  async searchProjects(searchParams: SearchProjectProposalDto) {
    const { searchTerm } = searchParams;
    const parsedDate = Date.parse(searchTerm || "");
    return await this.prisma.project.findMany({
      where: searchTerm
        ? {
            OR: [
              { project_title: { contains: searchTerm, mode: "insensitive" } },
              { sector: { contains: searchTerm, mode: "insensitive" } },

              !isNaN(parsedDate)
                ? {
                    created_at: {
                      gte: new Date(new Date(searchTerm).setHours(0, 0, 0, 0)),
                      lt: new Date(
                        new Date(searchTerm).setHours(23, 59, 59, 999),
                      ),
                    },
                  }
                : {},
            ],
          }
        : {},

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
   * Filter projects by date range, sector, and success rate
   */
  async filterProjects(filterParams: FilterProjectProposalDto) {
    const dateFrom = filterParams.dateFrom
      ? new Date(filterParams.dateFrom)
      : undefined;

    const dateTo = filterParams.dateTo
      ? new Date(filterParams.dateTo)
      : undefined;

    const minSuccessRate = filterParams.minSuccessRate
      ? Number(filterParams.minSuccessRate)
      : undefined;

    const maxSuccessRate = filterParams.maxSuccessRate
      ? Number(filterParams.maxSuccessRate)
      : undefined;

    return this.prisma.project.findMany({
      where: {
        AND: [
          dateFrom || dateTo
            ? {
                created_at: {
                  gte: dateFrom,
                  lte: dateTo,
                },
              }
            : {},

          filterParams.sector ? { sector: filterParams.sector } : {},

          minSuccessRate || maxSuccessRate
            ? {
                overall_success_score: {
                  gte: minSuccessRate,
                  lte: maxSuccessRate,
                },
              }
            : {},
        ],
      },

      orderBy: { created_at: "desc" },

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
}
