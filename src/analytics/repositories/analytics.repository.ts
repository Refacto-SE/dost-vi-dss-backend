import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectStatus } from "@/generated/prisma/enums";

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
    graduated: number;
    inProgress: number;
  }> {
    const [total, evaluated, graduated, inProgress] = await Promise.all([
      this.prisma.project.count(),
      this.prisma.project.count({
        where: { meta_evaluation: { is: { NOT: {} } } },
      }),
      this.prisma.project.count({
        where: { status: ProjectStatus.GRADUATED },
      }),
      this.prisma.project.count({
        where: { status: ProjectStatus.INPROGRESS },
      }),
    ]);

    return { total, evaluated, graduated, inProgress };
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
