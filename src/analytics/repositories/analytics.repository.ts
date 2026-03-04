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
    averageSuccessRate: number | null;
  }> {
    const [total, evaluated, successful, avgSuccessRate] = await Promise.all([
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

      this.prisma.metaEvaluation.aggregate({
        _avg: {
          overall_success_rate: true,
        },
      }),
    ]);

    return {
      total,
      evaluated,
      successful,
      averageSuccessRate: avgSuccessRate._avg.overall_success_rate ?? null,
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
      created_at: Date;
      proponent: {
        name: string;
      };
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }[]
  > {
    const projects = await this.prisma.project.findMany({
      select: {
        id: true,
        project_title: true,
        created_at: true,
        meta_evaluation: {
          select: {
            overall_success_rate: true,
          },
        },
        proponent: {
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        created_at: "desc",
      },
      take: 5,
    });

    return projects;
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
    const factors = await this.prisma.evaluation.findMany({
      where: {
        project_section: {
          project: {
            meta_evaluation: {
              overall_success_rate: {
                gte: SUCCESS_THRESHOLD,
              },
            },
          },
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
    totalProjects: number;
    averageSuccessRate: number | null;
    projects: {
      budget: string;
      sector: string;
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }[];
  }> {
    const [totalProjects, projects, avgSuccessRate] = await Promise.all([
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

      this.prisma.metaEvaluation.aggregate({
        _avg: {
          overall_success_rate: true,
        },
      }),
    ]);

    return {
      totalProjects,
      projects,
      averageSuccessRate:
        avgSuccessRate._avg.overall_success_rate === null
          ? null
          : avgSuccessRate._avg.overall_success_rate,
    };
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

  async getDashboardAnalytics() {
    return await this.prisma.project.findMany({
      where: {
        meta_evaluation: {
          isNot: null,
        },
      },
      select: {
        project_title: true,
        sector: true,
        proponent: {
          select: {
            name: true,
          },
        },
        meta_evaluation: {
          select: {
            project_id: true,
            overall_success_rate: true,
            overall_confidence: true,
            status_label: true,
            evaluated_at: true,
          },
        },
        project_sections: {
          select: {
            evaluations: {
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
            },
          },
        },
      },
    });
  }
}
