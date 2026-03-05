import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsOptional,
  IsEnum,
  IsDateString,
  IsString,
  IsNumber,
} from "class-validator";

export enum ExportRange {
  QUARTERLY = "quarterly",
  SEMIANNUAL = "semiannual",
  ANNUAL = "annual",
  ALL = "all",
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

export class ExportResponseDto {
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
