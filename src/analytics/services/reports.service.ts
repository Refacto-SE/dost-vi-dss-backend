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
    const projects = await this.repo.getReportsAnalytics();

    const total_projects = projects.total_projects;

    const average = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const average_success_rate = average(
      projects.success_rates.map((sr) => sr.overall_success_rate),
    );

    const grouped: Record<
      string,
      { budgets: number[]; success_rates: number[] }
    > = {};

    projects.projects.forEach((p) => {
      const sector = p.sector;
      if (!grouped[sector]) {
        grouped[sector] = { budgets: [], success_rates: [] };
      }
      grouped[sector].budgets.push(Number(p.budget));
      if (p.meta_evaluation?.overall_success_rate != null) {
        grouped[sector].success_rates.push(
          p.meta_evaluation.overall_success_rate,
        );
      }
    });

    const sectors = Object.entries(grouped).map(([sector, data]) => ({
      sector,
      total_projects: data.budgets.length,
      average_budget: average(data.budgets),
      average_success_rate: average(data.success_rates),
    }));

    return { total_projects, average_success_rate, sectors };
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
