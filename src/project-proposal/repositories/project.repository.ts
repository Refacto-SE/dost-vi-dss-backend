import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
  SearchProjectProposalDto,
  ProjectDto,
  UpdateProjectProposalDto,
  ProjectProposalResponseDto,
  UpdateProjectSummaryDto,
  ProjectSummaryResponseDto,
} from "@/project-proposal/dto";
import { Prisma } from "@/generated/prisma/client";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";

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
  async create(data: ProjectDto, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.project.create({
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
        meta_evaluation: true,
        project_sections: {
          include: {
            section: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    });
  }

  /**
   * Find all projects for list view (optimized query)
   * Returns only fields needed for ProjectListDto
   */
  async findManyList(
    pagination: PaginationParams,
    filters?: {
      status?: ProjectStatus;
      proponent_id?: string;
    },
  ): Promise<
    PaginatedResponseDto<{
      status: ProjectStatus;
      id: string;
      project_title: string;
      budget: string;
      updated_at: Date;
      sector: string;
      proponent: {
        name: string;
      };
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }>
  > {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 10;
    const skip = (page - 1) * limit;

    const where = {
      ...(filters?.status && { status: filters.status }),
      ...(filters?.proponent_id && { proponent_id: filters.proponent_id }),
    };

    const [totalCount, projects] = await Promise.all([
      this.prisma.project.count({ where }),
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          project_title: true,
          sector: true,
          budget: true,
          status: true,
          updated_at: true,
          proponent: {
            select: {
              name: true,
            },
          },
          meta_evaluation: {
            select: {
              overall_success_rate: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
      }),
    ]);

    const pageCount = Math.ceil(totalCount / limit);

    return {
      data: projects,
      meta: {
        page,
        limit,
        itemCount: projects.length,
        totalCount,
        pageCount,
        hasPreviousPage: page > 1,
        hasNextPage: page < pageCount,
      },
    };
  }

  /**
   * Find all projects in minimal format (for dropdowns/lists)
   * Returns only: id, project_title, proponent_name, created_at
   */
  async findManyMinimal(filters?: {
    status?: ProjectStatus;
    proponent_id?: string;
  }) {
    return this.prisma.project.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.proponent_id && { proponent_id: filters.proponent_id }),
      },
      select: {
        id: true,
        project_title: true,
        sector: true,
        created_at: true,
        proponent: {
          select: {
            name: true,
          },
        },
        meta_evaluation: {
          select: {
            overall_success_rate: true,
            overall_confidence: true,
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
      },
    });
  }

  /**
   * Update a project
   */
  async update(
    id: string,
    data: UpdateProjectProposalDto,
  ): Promise<ProjectProposalResponseDto> {
    return this.prisma.project.update({
      where: { id },
      data,
      include: {
        proponent: true,
      },
    });
  }

  /**
   * Update project summary and related proponent fields
   */
  async updateSummary(
    id: string,
    data: UpdateProjectSummaryDto,
  ): Promise<ProjectSummaryResponseDto> {
    const hasAtLeastOneUpdateField =
      data.project_title !== undefined ||
      data.budget !== undefined ||
      data.sector !== undefined ||
      data.proponent_name !== undefined;

    if (!hasAtLeastOneUpdateField) {
      throw new BadRequestException(
        "At least one field must be provided for update",
      );
    }

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        ...(data.project_title && { project_title: data.project_title }),
        ...(data.budget && { budget: data.budget }),
        ...(data.sector && { sector: data.sector }),
        ...(data.proponent_name && {
          proponent: {
            update: {
              name: data.proponent_name,
            },
          },
        }),
      },
      select: {
        id: true,
        project_title: true,
        sector: true,
        budget: true,
        proponent: { select: { name: true } },
        meta_evaluation: { select: { evaluated_at: true } },
      },
    });

    return {
      id: updated.id,
      project_title: updated.project_title,
      budget: updated.budget,
      sector: updated.sector,
      proponent_name: updated.proponent.name,
      analysis_date: updated.meta_evaluation?.evaluated_at ?? null,
    };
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
      },
    });
  }
}
