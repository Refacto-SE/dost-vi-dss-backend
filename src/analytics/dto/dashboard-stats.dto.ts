import { ApiProperty } from "@nestjs/swagger";
import {
  IsNumber,
  IsString,
  IsArray,
  IsOptional,
  IsNotEmpty,
} from "class-validator";

export class MonthlySuccessRateDto {
  @ApiProperty({
    description: "Month in YYYY-MM format",
    example: "2026-02",
  })
  @IsString()
  @IsNotEmpty()
  month!: string;

  @ApiProperty({
    description: "Average success rate for the month",
    example: 78.5,
  })
  @IsNumber()
  average_success_rate!: number;
}

export class RecentEvaluations {
  @ApiProperty({
    description: "Project title",
    example: "AI-Powered Inventory System",
  })
  @IsString()
  @IsNotEmpty()
  project_title!: string;

  @ApiProperty({
    description: "Name of project proponent",
    example: "Tech Innovations Inc.",
  })
  @IsString()
  @IsNotEmpty()
  proponent!: string;

  @ApiProperty({
    description: "Date the project was evaluated or created",
    example: "2026-02-04T07:52:46.902Z",
  })
  @IsString()
  @IsNotEmpty()
  created_at!: string;

  @ApiProperty({
    description: "Overall success rate of the project",
    example: 78.5,
    nullable: true,
  })
  @IsOptional()
  @IsNumber()
  success_rate!: number | null;

  @ApiProperty({ description: "Evaluation status", example: "Successful" })
  @IsString()
  @IsNotEmpty()
  evaluation_status!: string;
}

export class MonthlyUpdates {
  @ApiProperty({
    description: "Percentage change of success rate compared to previous month",
    example: 3.5,
    nullable: true,
  })
  @IsOptional()
  @IsNumber()
  success_rate_change!: number | null;

  @ApiProperty({
    description: "Number of projects added this month",
    example: 5,
  })
  @IsNumber()
  projects_added!: number;
}

export class TopSuccessFactors {
  @ApiProperty({
    description: "Name of the success factor",
    example: "Technical Viability",
  })
  @IsString()
  @IsNotEmpty()
  factor!: string;

  @ApiProperty({
    description: "Average impact score for this factor",
    example: 82.4,
  })
  @IsNumber()
  impact_score!: number;
}

export class DashboardStatsDto {
  @ApiProperty({
    description: "Total number of projects in the system",
    example: 120,
  })
  @IsNumber()
  total_projects!: number;

  @ApiProperty({
    description: "Number of projects that have been evaluated",
    example: 95,
  })
  @IsNumber()
  evaluated_projects!: number;

  @ApiProperty({ description: "Number of graduated projects", example: 30 })
  @IsNumber()
  graduated_projects!: number;

  @ApiProperty({
    description: "Number of projects currently in progress",
    example: 50,
  })
  @IsNumber()
  in_progress_projects!: number;

  @ApiProperty({
    description: "Ratio of evaluated to total projects",
    example: 0.79,
  })
  @IsNumber()
  evaluation_rate!: number;
}

export class DashboardAnalyticsDto {
  @ApiProperty({ type: DashboardStatsDto })
  dashboard_stats!: DashboardStatsDto;

  @ApiProperty({ type: MonthlyUpdates })
  monthly_updates!: MonthlyUpdates;

  @ApiProperty({ type: [MonthlySuccessRateDto] })
  @IsArray()
  monthly_success_rate!: MonthlySuccessRateDto[];

  @ApiProperty({ type: [TopSuccessFactors] })
  @IsArray()
  top_success_factors!: TopSuccessFactors[];

  @ApiProperty({ type: [RecentEvaluations] })
  @IsArray()
  recent_evaluations!: RecentEvaluations[];
}
