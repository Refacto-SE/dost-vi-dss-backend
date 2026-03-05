import { ProjectStatus } from "@/generated/prisma/enums";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsOptional,
  IsEnum,
  IsDateString,
  IsString,
  IsNumber,
  IsInt,
  Min,
  ValidateNested,
  IsArray,
} from "class-validator";

export enum ExportRange {
  QUARTERLY = "quarterly",
  SEMIANNUAL = "semiannual",
  ANNUAL = "annual",
  ALL = "all",
}

export class ActionItemDto {
  @ApiProperty({
    example: "Strengthen monitoring and evaluation framework with clear KPIs",
    description: "Recommended action item description",
  })
  @IsString()
  description!: string;

  @ApiProperty({
    example: 1,
    description: "Order of the action item in the recommendation list",
  })
  @IsInt()
  @Min(1)
  display_order!: number;
}

export class RecommendationDto {
  @ApiProperty({
    example: "Technical",
    description: "Recommendation category",
  })
  @IsString()
  category!: string;

  @ApiProperty({
    example:
      "To enhance project success in the Technical Viability dimension, focus on strengthening key areas identified during evaluation.",
    description: "Detailed explanation of the recommendation",
  })
  @IsString()
  description!: string;

  @ApiProperty({
    example: "High Impact",
    description: "Impact level of the recommendation",
  })
  @IsString()
  impact_level!: string;

  @ApiProperty({
    example: "Strengthen Technical Viability Implementation",
    description: "Title of the recommendation",
  })
  @IsString()
  title!: string;

  @ApiProperty({
    type: [ActionItemDto],
    description: "List of action items for this recommendation",
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ActionItemDto)
  action_items!: ActionItemDto[];
}

export class SectionFactorDto {
  @ApiProperty({
    example: "Technical Viability",
    description: "Name of the evaluated section",
  })
  @IsString()
  factor_name!: string;

  @ApiProperty({
    example: 79.99,
    description: "Success score for the section",
  })
  @IsNumber()
  score!: number;
}

export class AnalysisSummaryDto {
  @ApiProperty({
    example:
      "Strong technical foundation with experienced team. Adequate financial backing and clear implementation roadmap.",
    description: "Strengths identified in the project",
  })
  @IsString()
  strengths!: string;

  @ApiProperty({
    example:
      "Timeline may need adjustment for procurement phase. Risk mitigation strategies could be strengthened.",
    description: "Areas that need attention",
  })
  @IsString()
  areas_for_attention!: string;

  @ApiProperty({
    example:
      "Growing demand for renewable energy solutions in rural communities.",
    description: "Market analysis and assessment",
  })
  @IsString()
  market_assessment!: string;
}

export class ExportOneProjectDto {
  @ApiProperty({ example: "Solar-Powered Community Water System" })
  @IsString()
  project_title!: string;

  @ApiProperty({ example: "Green Energy Solutions Ltd." })
  @IsString()
  company_name!: string;

  @ApiProperty({ example: "Renewable Energy" })
  @IsString()
  sector!: string;

  @ApiProperty({ example: "1200000" })
  @IsString()
  budget!: string;

  @ApiProperty({ example: "INPROGRESS" })
  @IsEnum(ProjectStatus)
  project_status!: ProjectStatus;

  @ApiProperty({ example: 78.5 })
  @IsNumber()
  success_score!: number;

  @ApiProperty({ example: 85 })
  @IsNumber()
  confidence_score!: number;

  @ApiProperty({ example: "Recommended for Approval" })
  @IsString()
  status_label!: string;

  @ApiProperty({
    example: "2026-03-04T04:20:45.441Z",
    description: "Date when the evaluation was completed",
  })
  @IsString()
  evaluated_at!: string;

  @ApiProperty({
    type: AnalysisSummaryDto,
  })
  @ValidateNested()
  @Type(() => AnalysisSummaryDto)
  analysis_summary!: AnalysisSummaryDto;

  @ApiProperty({
    type: [SectionFactorDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionFactorDto)
  section_factors!: SectionFactorDto[];

  @ApiProperty({
    type: [RecommendationDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecommendationDto)
  recommendations!: RecommendationDto[];
}

export class ExportQueryDto {
  @ApiPropertyOptional({
    enum: ExportRange,
    example: "quarterly",
    description: "Predefined export date range",
  })
  @IsOptional()
  @IsEnum(ExportRange)
  range?: ExportRange;

  @ApiPropertyOptional({
    example: "2026-01-01",
    description: "Custom start date",
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: "2026-03-01",
    description: "Custom end date",
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class ExportAllProjectDto {
  @ApiProperty({
    example: "AI-Powered Inventory System",
    description: "Title of the project",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    example: "Tech Innovations Inc.",
    description: "Name of the company or proponent",
  })
  @IsString()
  company_name!: string;

  @ApiProperty({
    example: "Information Technology",
    description: "Industry sector of the project",
  })
  @IsString()
  sector!: string;

  @ApiProperty({
    example: "500000",
    description: "Allocated or requested budget for the project",
  })
  @IsString()
  budget!: string;

  @ApiProperty({
    example: 78.5,
    description: "Calculated success score of the project",
  })
  @IsNumber()
  success_score!: number;

  @ApiProperty({
    example: "Successful",
    description: "Human-readable evaluation status",
  })
  @IsString()
  status_label!: string;

  @ApiProperty({
    example: "2026-02-04T07:52:46.902Z",
    description: "Date and time when the project was evaluated",
  })
  @IsDateString()
  evaluated_at!: string;

  @ApiProperty({
    example: "Completed",
    description: "Current lifecycle status of the project",
  })
  @IsString()
  project_status!: string;
}
