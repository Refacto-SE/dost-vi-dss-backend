import { ApiProperty } from "@nestjs/swagger";

export class MonthlySuccessRateDto {
  month!: string;
  average_success_rate!: number;
}

export class RecentEvaluations {
  project_title!: string;
  proponent!: string;
  created_at!: string;
  success_rate!: number | null;
  evaluation_status!: string;
}

export class MonthlyUpdates {
  success_rate_change!: number | null;
  projects_added!: number;
}

export class TopSuccessFactors {
  factor!: string;
  impact_score!: number;
}

export class DashboardStatsDto {
  @ApiProperty({
    description: "Total number of projects in the system",
    example: 120,
  })
  total_projects!: number;

  @ApiProperty({
    description: "Number of projects that have been evaluated",
    example: 95,
  })
  evaluated_projects!: number;

  @ApiProperty({
    description: "Number of graduated projects",
    example: 30,
  })
  graduated_projects!: number;

  @ApiProperty({
    description: "Number of projects currently in progress",
    example: 50,
  })
  in_progress_projects!: number;

  @ApiProperty({
    description: "Ratio of evaluated to total projects",
    example: 0.79,
  })
  evaluation_rate!: number;
}

export class DashboardAnalyticsDto {
  dashboard_stats!: DashboardStatsDto;
  monthly_updates!: MonthlyUpdates;
  monthly_success_rate!: MonthlySuccessRateDto[];
  top_success_factors!: TopSuccessFactors[];
  recent_evaluations!: RecentEvaluations[];
}
