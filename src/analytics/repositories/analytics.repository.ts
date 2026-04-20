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
                success_label: true,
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

  /**
   * Count training data records eligible for retraining.
   * Eligible = not yet included in training AND has outcome data AND no data quality error.
   */
  async getEligibleRetrainCount(): Promise<number> {
    return this.prisma.training_Data.count({
      where: {
        included_in_training: false,
        OR: [
          { project_status_snapshot: { not: null } },
          { repayment_rate_snapshot: { not: null } },
        ],
        NOT: {
          last_retrain_error: {
            startsWith: "DATA_QUALITY_ERROR",
          },
        },
      },
    });
  }

  /**
   * Get the timestamp of the most recent successful retraining batch.
   */
  async getLastRetrainedAt(): Promise<Date | null> {
    const record = await this.prisma.training_Data.findFirst({
      where: {
        included_in_training: true,
      },
      orderBy: {
        included_in_training_at: "desc",
      },
      select: {
        included_in_training_at: true,
      },
    });

    return record?.included_in_training_at ?? null;
  }
}
