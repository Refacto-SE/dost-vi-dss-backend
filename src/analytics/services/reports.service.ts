import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  ReportsAnalyticsDTO,
  SectorAnalyticsDTO,
} from "@/analytics/dto/reports-page-analytics.dto";

@Injectable()
export class ReportsService {
  constructor(private repo: AnalyticsRepository) {}

  async getReportsAnalytics(): Promise<ReportsAnalyticsDTO> {
    const data = await this.repo.getReportsAnalytics();
    const { total_projects, projects } = data;

    const evaluatedProjects = projects.filter(
      (p) => p.meta_evaluation?.overall_success_rate != null,
    );

    const evaluated_count = evaluatedProjects.length;

    const successful_count = evaluatedProjects.filter(
      (p) => p.meta_evaluation!.overall_success_rate >= 75,
    ).length;

    const overall_success_rate =
      evaluated_count === 0
        ? 0
        : Math.round((successful_count / evaluated_count) * 100);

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

        if (rate >= 75) {
          grouped[sector].successful++;
        }
      }
    });

    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const sectors = Object.entries(grouped).map(([sector, data]) => ({
      sector,
      total_projects: data.budgets.length,
      average_budget: average(data.budgets),
      average_success_rate: average(
        projects
          .filter((p) => p.meta_evaluation !== null)
          .map((p) => p.meta_evaluation!.overall_success_rate),
      ),
    }));

    return {
      total_projects,
      evaluated_projects: evaluated_count,
      successful_projects: successful_count,
      overall_success_rate,
      sectors,
    };
  }

  async getSectorAnalytics(sector: string): Promise<SectorAnalyticsDTO> {
    const projects = await this.repo.getSectorAnalytics(sector);

    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    if (projects?.length === 0) {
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
