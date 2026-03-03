import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  ReportsAnalyticsDto,
  SectorAnalyticsDto,
} from "@/analytics/dto/reports-page-analytics.dto";
import { SUCCESS_THRESHOLD } from "@/analytics/constants";
import { average } from "@/analytics/utils";
import { PaginationParams } from "@/common/dto/pagination.dto";

@Injectable()
export class ReportsService {
  constructor(private repo: AnalyticsRepository) {}

  async getReportsAnalytics(): Promise<ReportsAnalyticsDto> {
    const data = await this.repo.getReportsAnalytics();
    const { totalProjects, projects, averageSuccessRate } = data;

    const evaluatedProjects = projects.filter(
      (p) => p.meta_evaluation?.overall_success_rate != null,
    );

    const evaluatedCount = evaluatedProjects.length;

    const successfulCount = evaluatedProjects.filter(
      (p) => p.meta_evaluation!.overall_success_rate >= SUCCESS_THRESHOLD,
    ).length;

    const grouped: Record<
      string,
      { budgets: number[]; evaluated: number; successful: number }
    > = {};

    projects.forEach((p) => {
      const sector = p.sector;

      if (!grouped[sector]) {
        grouped[sector] = {
          budgets: [],
          evaluated: 0,
          successful: 0,
        };
      }

      grouped[sector].budgets.push(Number(p.budget));

      const rate = p.meta_evaluation?.overall_success_rate;

      if (rate != null) {
        grouped[sector].evaluated++;

        if (rate >= SUCCESS_THRESHOLD) {
          grouped[sector].successful++;
        }
      }
    });

    const sectors = Object.entries(grouped).map(([sector, data]) => {
      const successRates = projects
        .filter(
          (p) =>
            p.sector === sector &&
            p.meta_evaluation?.overall_success_rate != null,
        )
        .map((p) => p.meta_evaluation!.overall_success_rate);

      return {
        sector,
        total_projects: data.budgets.length,
        average_budget: average(data.budgets),
        average_success_rate: average(successRates),
      };
    });

    return {
      total_projects: totalProjects,
      evaluated_projects: evaluatedCount,
      successful_projects: successfulCount,
      average_success_rate: averageSuccessRate,
      sectors,
    };
  }

  async getSectorAnalytics(
    pagination: PaginationParams,
    sector: string,
  ): Promise<SectorAnalyticsDto> {
    const projects = await this.repo.getSectorAnalytics(pagination, sector);

    const sectorProjects = projects.data.filter((p) => p.sector === sector);

    if (sectorProjects?.length === 0) {
      return {
        sector,
        projects: {
          data: [],
          meta: {
            page: pagination.page ?? 1,
            limit: pagination.limit ?? 10,
            itemCount: 0,
            pageCount: 0,
            totalCount: 0,
            hasPreviousPage: false,
            hasNextPage: false,
          },
        },
        total_projects: 0,
        average_budget: null,
        average_success_rate: null,
      };
    }

    return {
      sector,
      projects: { data: sectorProjects, meta: projects.meta },
      total_projects: sectorProjects.length,
      average_budget: average(sectorProjects.map((p) => Number(p.budget))),
      average_success_rate: average(
        sectorProjects
          .filter((p) => p.meta_evaluation !== null)
          .map((p) => p.meta_evaluation!.overall_success_rate),
      ),
    };
  }
}
