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
      overall_success_score: number;
    }[]
  > {
    const projects = await this.prisma.project.findMany({
      select: {
        created_at: true,
        overall_success_score: true,
      },
    });

    return projects;
  }

  async getRecentEvaluations() {
    const projects = await this.prisma.project.findMany({
      select: {
        project_title: true,
        created_at: true,
        overall_success_score: true,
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
        overall_success_score: true,
        created_at: true,
      },
    });

    return updates;
  }
}
