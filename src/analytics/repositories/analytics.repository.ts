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
