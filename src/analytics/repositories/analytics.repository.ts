import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { SUCCESS_THRESHOLD } from "@/analytics/constants";
import { SectorProjectsDto } from "@/analytics/dto";
import {
  PaginatedResponseDto,
  PaginationParams,
} from "@/common/dto/pagination.dto";

/**
 * Repository for analytics queries.
 * Provides specialized queries for evaluated projects and statistics.
 */
@Injectable()
export class AnalyticsRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Get dashboard statistics
   */
  async getDashboardCounts(): Promise<{
    total: number;
    evaluated: number;
    successful: number;
    successRate: number;
  }> {
    const [total, evaluated, successful] = await Promise.all([
      this.prisma.project.count(),

      this.prisma.project.count({
        where: {
          meta_evaluation: { is: { NOT: {} } },
        },
      }),

      this.prisma.project.count({
        where: {
          meta_evaluation: {
            is: {
              overall_success_rate: {
                gte: SUCCESS_THRESHOLD,
              },
            },
          },
        },
      }),
    ]);

    const successRate =
      evaluated > 0 ? Math.round((successful / evaluated) * 100) : 0;

    return {
      total,
      evaluated,
      successful,
      successRate,
    };
  }

  async getMonthlySuccessRate(): Promise<
    {
      created_at: Date;
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }[]
  > {
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 6);

    const projects = await this.prisma.project.findMany({
      where: {
        created_at: {
          gte: sixMonthsAgo,
          lte: now,
        },
      },
      select: {
        created_at: true,
        meta_evaluation: {
          select: {
            overall_success_rate: true,
          },
        },
      },
    });

    return projects;
  }

  async getRecentEvaluations(): Promise<
    {
      id: string;
      project_title: string;
      evaluated_at: Date;
      proponent: { name: string };
      overall_success_rate: number;
    }[]
  > {
    const evaluations = await this.prisma.metaEvaluation.findMany({
      orderBy: { evaluated_at: "desc" },
      take: 5,
      select: {
        overall_success_rate: true,
        project: {
          select: {
            id: true,
            project_title: true,
            proponent: { select: { name: true } },
          },
        },
        evaluated_at: true,
      },
    });

    return evaluations.map((e) => ({
      id: e.project.id,
      project_title: e.project.project_title,
      proponent: e.project.proponent,
      evaluated_at: e.evaluated_at,
      overall_success_rate: e.overall_success_rate,
    }));
  }

  async getTopSuccessFactors(): Promise<
    {
      success_score: number;
      project_section: {
        section: {
          name: string;
        };
      };
    }[]
  > {
    const now = new Date();
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(now.getMonth() - 12);

    const factors = await this.prisma.evaluation.findMany({
      where: {
        evaluated_at: {
          gte: twelveMonthsAgo,
          lte: now,
        },
      },
      select: {
        success_score: true,
        project_section: {
          select: {
            section: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    return factors;
  }

  async getReportsAnalytics(): Promise<{
    total_projects: number;
    projects: {
      budget: string;
      sector: string;
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }[];
  }> {
    const [total_projects, projects] = await Promise.all([
      this.prisma.project.count(),
      this.prisma.project.findMany({
        select: {
          sector: true,
          budget: true,
          meta_evaluation: {
            select: {
              overall_success_rate: true,
            },
          },
        },
      }),
    ]);

    return { total_projects, projects };
  }

  async getSectorAnalytics(
    pagination: PaginationParams,
    sector: string,
  ): Promise<PaginatedResponseDto<SectorProjectsDto>> {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 5;
    const skip = (page - 1) * limit;

    const [totalCount, projects] = await Promise.all([
      this.prisma.project.count({
        where: { sector },
      }),
      this.prisma.project.findMany({
        where: { sector },
        skip,
        take: limit,
        select: {
          id: true,
          proponent_id: true,
          project_title: true,
          budget: true,
          status: true,
          created_at: true,
          updated_at: true,
          sector: true,
          meta_evaluation: {
            select: {
              overall_success_rate: true,
            },
          },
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
}
