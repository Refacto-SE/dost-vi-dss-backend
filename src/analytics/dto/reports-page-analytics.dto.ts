class SectorPerformanceDTO {
  sector!: string;
  total_projects!: number;
  average_budget!: number;
  average_success_rate!: number;
}

export class ReportsAnalyticsDTO {
  total_projects!: number;
  average_success_rate!: number;
  sectors!: SectorPerformanceDTO[];
}
