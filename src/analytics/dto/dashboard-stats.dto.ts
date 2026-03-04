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
    description: "Average success rate across all evaluated projects",
  })
  @IsInt()
  @Min(0)
  average_success_rate!: number | null;
}

export class DashboardAnalyticsDto1 {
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

export class SectionFactors {
  @ApiProperty({
    example: "Financial Viability",
    description: "Name of the evaluation factor/section",
  })
  @IsString()
  factor_name!: string;

  @ApiProperty({
    example: 85,
    description: "Success score given for this factor",
  })
  @IsNumber()
  @Min(0)
  score!: number;
}

export class DashboardAnalyticsDto {
  @ApiProperty({
    example: "a3f1c8e2-8b1c-4b5f-9d4a-123456789abc",
    description: "Unique identifier of the project",
  })
  @IsString()
  project_id!: string;

  @ApiProperty({
    example: "Sustainable Agriculture Initiative",
    description: "Title of the project",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    example: "Juan Bakery",
    description: "Name of the project proponent",
  })
  @IsString()
  proponent_name!: string;

  @ApiProperty({
    example: "Agriculture",
    description: "Sector classification of the project",
  })
  @IsString()
  sector!: string;

  @ApiProperty({
    example: 82.5,
    description: "Overall computed success score of the project",
  })
  @IsNumber()
  @Min(0)
  success_score!: number;

  @ApiProperty({
    example: 90,
    description: "Overall evaluator confidence score",
  })
  @IsNumber()
  @Min(0)
  confidence_score!: number;

  @ApiProperty({
    example: "APPROVED",
    description: "Final evaluation status label of the project",
  })
  @IsString()
  status_label!: string;

  @ApiProperty({
    example: "2026-03-04T14:30:00.000Z",
    description: "Date and time when the project was evaluated (ISO format)",
  })
  @IsString()
  evaluated_at!: string;

  @ApiProperty({
    type: [SectionFactors],
    description: "List of evaluation section factors and their scores",
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionFactors)
  section_factors!: SectionFactors[];
}
