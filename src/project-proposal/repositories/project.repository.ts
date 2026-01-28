import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import { SearchProjectProposalDto } from "@/project-proposal/dto/search-project-proposal.dto";
import { FilterProjectProposalDto } from "@/project-proposal/dto/filter-project-proposal.dto";
import { Prisma } from "@/generated/prisma/client";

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
    const query = searchParams.query?.trim();

    if (!query) {
      return await this.prisma.project.findMany({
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

    const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

    const isValidISODate = (dateString: string): boolean => {
      if (!ISO_DATE_REGEX.test(dateString)) return false;

      const date = new Date(dateString + "T00:00:00.000Z");
      if (!isNaN(date.getTime())) {
        const [year, month, day] = dateString.split("-").map(Number);
        return (
          date.getUTCFullYear() === year &&
          date.getUTCMonth() === month - 1 &&
          date.getUTCDate() === day
        );
      }
      return false;
    };

    const parsedDate = isValidISODate(query)
      ? new Date(query + "T00:00:00.000Z")
      : null;

    const searchConditions: Prisma.ProjectWhereInput[] = [
      { project_title: { contains: query, mode: "insensitive" } },
      { sector: { contains: query, mode: "insensitive" } },
    ];

    if (parsedDate) {
      searchConditions.push({
        created_at: {
          gte: parsedDate,
          lt: new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000),
        },
      });
    }

    return await this.prisma.project.findMany({
      where: {
        OR: searchConditions,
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
    });
  }
  /**
   * Filter projects by date range, sector, and success rate
   */
  async filterProjects(filterParams: FilterProjectProposalDto) {
    const dateFrom = filterParams.dateFrom
      ? new Date(new Date(filterParams.dateFrom).setHours(0, 0, 0, 0))
      : undefined;

    const dateTo = filterParams.dateTo
      ? new Date(new Date(filterParams.dateTo).setHours(23, 59, 59, 999))
      : undefined;

    const minSuccess = filterParams.minSuccessRate ?? 0;
    const maxSuccess = filterParams.maxSuccessRate ?? 100;

    return this.prisma.project.findMany({
      where: {
        AND: [
          dateFrom || dateTo
            ? {
                created_at: {
                  ...(dateFrom ? { gte: dateFrom } : {}),
                  ...(dateTo ? { lte: dateTo } : {}),
                },
              }
            : {},

          filterParams.sector
            ? { sector: { equals: filterParams.sector, mode: "insensitive" } }
            : {},

          filterParams.minSuccessRate !== undefined ||
          filterParams.maxSuccessRate !== undefined
            ? {
                overall_success_score: {
                  gte: minSuccess,
                  lte: maxSuccess,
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
