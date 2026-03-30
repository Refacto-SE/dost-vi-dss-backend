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
   * Get dashboard data
   */
  async getDashboard() {
    return this.prisma.project.findMany({
      where: {
        meta_evaluation: {
          isNot: null,
        },
      },
      select: {
        project_title: true,
        sector: true,
        status: true,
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
            section: {
              select: {
                name: true,
              },
            },
            evaluations: {
              select: {
                classification: true,
              },
            },
          },
        },
      },
      orderBy: {
        meta_evaluation: {
          evaluated_at: "desc",
        },
      },
    });
  }
}
