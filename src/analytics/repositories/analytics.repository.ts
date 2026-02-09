import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";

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
                gte: 75,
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
    const projects = await this.prisma.project.findMany({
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
    });

    return projects;
  }

  async getMonthlyUpdates() {
    const updates = await this.prisma.project.findMany({
      select: {
        created_at: true,
        meta_evaluation: {
          select: {
            overall_success_rate: true,
          },
        },
      },
    });

    return updates;
  }

  async getTopSuccessFactors() {
    const factors = await this.prisma.evaluation.findMany({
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
}
