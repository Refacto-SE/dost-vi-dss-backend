import { Injectable } from "@nestjs/common";
import { AnalyticsRepository } from "@/analytics/repositories";

@Injectable()
export class ReportsService {
  constructor(private repo: AnalyticsRepository) {}
  async getReportsAnalytics() {
    return await this.repo.getReportsAnalytics();
  }
}
