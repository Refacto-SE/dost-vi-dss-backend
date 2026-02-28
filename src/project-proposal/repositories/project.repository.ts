import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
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
      search?: string;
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
    const limit = pagination.limit ?? 5;
    const skip = (page - 1) * limit;

    const search = filters?.search?.trim();

    const searchConditions: Prisma.ProjectWhereInput[] = search
      ? [
          {
            project_title: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            sector: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            proponent: {
              name: {
                contains: search,
                mode: "insensitive",
              },
            },
          },
        ]
      : [];

    const where = {
      ...(filters?.status && { status: filters.status }),
      ...(filters?.proponent_id && { proponent_id: filters.proponent_id }),
      ...(search && {
        OR: searchConditions,
      }),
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
   * Get status counts for all projects
   * Returns an object with status as key and count as value, e.g.: {"ONGOING": 10, "COMPLETED": 5}
   */

  async getStatusCounts() {
    const counts = await this.prisma.project.groupBy({
      by: ["status"],
      _count: { status: true },
    });

    return counts;
  }
  /**
   * Find all projects in minimal format (for dropdowns/lists)
   * Returns only: id, project_title, proponent_name, created_at (latest 5)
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
      take: 5,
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
}
