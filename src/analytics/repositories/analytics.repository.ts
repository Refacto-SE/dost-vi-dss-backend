import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { SUCCESS_THRESHOLD } from "@/analytics/constants";
import {
  ReportsAnalyticsDTO,
  SectorAnalyticsDTO,
} from "@/analytics/dto/reports-page-analytics.dto";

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
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(now.getMonth() - 12);

    const projects = await this.prisma.project.findMany({
      where: {
        created_at: {
          gte: twelveMonthsAgo,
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

  async getRecentEvaluations() {
    const projects = await this.prisma.project.findMany({
      select: {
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

  async getTopSuccessFactors() {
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
    success_rates: { overall_success_rate: number }[];
    projects: {
      budget: string;
      sector: string;
      meta_evaluation: {
        overall_success_rate: number;
      } | null;
    }[];
  }> {
    const [total_projects, success_rates, projects] = await Promise.all([
      this.prisma.project.count(),
      this.prisma.metaEvaluation.findMany({
        select: {
          overall_success_rate: true,
        },
      }),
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

    return { total_projects, success_rates, projects };

    // const average_success_rate = average(
    //   success_rates.map((sr) => sr.overall_success_rate),
    // );

    // const grouped: Record<
    //   string,
    //   { budgets: number[]; success_rates: number[] }
    // > = {};

    // projects.forEach((p) => {
    //   const sector = p.sector;
    //   if (!grouped[sector]) {
    //     grouped[sector] = { budgets: [], success_rates: [] };
    //   }
    //   grouped[sector].budgets.push(Number(p.budget));
    //   if (p.meta_evaluation?.overall_success_rate != null) {
    //     grouped[sector].success_rates.push(
    //       p.meta_evaluation.overall_success_rate,
    //     );
    //   }
    // });

    // const sectors = Object.entries(grouped).map(([sector, data]) => ({
    //   sector,
    //   total_projects: data.budgets.length,
    //   average_budget: average(data.budgets),
    //   average_success_rate: average(data.success_rates),
    // }));

    // return { total_projects, average_success_rate, sectors };
  }

  async getSectorAnalytics(sector: string): Promise<SectorAnalyticsDTO> {
    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const projects = await this.prisma.project.findMany({
      where: { sector },
      include: {
        meta_evaluation: true,
      },
    });

    if (projects.length === 0) {
      return {
        sector,
        projects: [],
        total_projects: 0,
        average_budget: 0,
        average_success_rate: 0,
      };
    }

    return {
      sector,
      projects,
      total_projects: projects.length,
      average_budget: average(projects.map((p) => Number(p.budget))),
      average_success_rate: average(
        projects
          .filter((p) => p.meta_evaluation !== null)
          .map((p) => p.meta_evaluation!.overall_success_rate),
      ),
    };
  }
}
