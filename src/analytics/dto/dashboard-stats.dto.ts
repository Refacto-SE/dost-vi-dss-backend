export class DashboardStatsDto {
  total_projects!: number;
  evaluated_projects!: number;
  graduated_projects!: number;
  in_progress_projects!: number;
  evaluation_rate!: number;

  constructor(partial: Partial<DashboardStatsDto>) {
    Object.assign(this, partial);
  }
}
