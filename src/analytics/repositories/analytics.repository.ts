import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ProjectStatus } from "../../generated/prisma/enums";

/**
 * Repository for analytics queries.
 * Provides specialized queries for evaluated projects and statistics.
 */
@Injectable()
export class AnalyticsRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Find evaluated projects with pagination
   */
  async findEvaluatedProjects(params: {
    skip: number;
    take: number;
    sortField: string;
    sortOrder: "asc" | "desc";
  }) {
    return this.prisma.project.findMany({
      where: {
        prediction_summary: { not: null },
      },
      include: {
        proponent: {
          select: {
            name: true,
          },
        },
        project_sections: {
          include: {
            evaluations: {
              orderBy: { evaluated_at: "desc" },
              take: 1,
              select: {
                evaluated_at: true,
                success_score: true,
              },
            },
          },
        },
      },
      skip: params.skip,
      take: params.take,
      orderBy: {
        [params.sortField]: params.sortOrder,
      },
    });
  }

  /**
   * Count total evaluated projects
   */
  async countEvaluatedProjects(): Promise<number> {
    return this.prisma.project.count({
      where: {
        prediction_summary: { not: null },
      },
    });
  }

  /**
   * Find project with recommendations
   */
  async findProjectWithRecommendations(projectId: string) {
    return this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        proponent: {
          select: {
            name: true,
          },
        },
        project_sections: {
          include: {
            section: true,
            evaluations: {
              orderBy: { evaluated_at: "desc" },
              take: 1,
              include: {
                recommendations: true,
              },
            },
          },
        },
      },
    });
  }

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
        where: { prediction_summary: { not: null } },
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
}
