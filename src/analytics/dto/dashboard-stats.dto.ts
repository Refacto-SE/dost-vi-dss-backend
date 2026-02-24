import { ApiProperty } from "@nestjs/swagger";
import {
  IsNumber,
  IsString,
  IsArray,
  IsOptional,
  IsNotEmpty,
  Min,
  IsInt,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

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

export class RecentEvaluationsDto {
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
  evaluated_at!: string;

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

export class TopSuccessFactorsDto {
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
    example: 247,
    description: "Total number of projects in the system",
  })
  @IsInt()
  @Min(0)
  total_projects!: number;

  @ApiProperty({
    example: 230,
    description: "Total number of evaluated projects",
  })
  @IsInt()
  @Min(0)
  evaluated_projects!: number;

  @ApiProperty({
    example: 217,
    description: "Number of successful projects (score ≥ 75)",
  })
  @IsInt()
  @Min(0)
  successful_projects!: number;

  @ApiProperty({
    example: 94,
    description:
      "Success rate percentage calculated as (successful / evaluated) × 100",
  })
  @IsInt()
  @Min(0)
  success_rate!: number;
}

export class DashboardAnalyticsDto {
  @ApiProperty({ type: DashboardStatsDto })
  @ValidateNested()
  @Type(() => DashboardStatsDto)
  dashboard_stats!: DashboardStatsDto;

  @ApiProperty({ type: [MonthlySuccessRateDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MonthlySuccessRateDto)
  monthly_success_rate!: MonthlySuccessRateDto[];

  @ApiProperty({ type: [TopSuccessFactorsDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TopSuccessFactorsDto)
  top_success_factors!: TopSuccessFactorsDto[];

  @ApiProperty({ type: [RecentEvaluationsDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecentEvaluationsDto)
  recent_evaluations!: RecentEvaluationsDto[];
}
