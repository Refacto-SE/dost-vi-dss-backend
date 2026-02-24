import {
  IsArray,
  IsNumber,
  IsString,
  ValidateNested,
  IsEnum,
  IsDate,
  IsOptional,
  IsInt,
  Min,
  Max,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ProjectStatus } from "@/generated/prisma/client";
import { PaginatedResponseDto } from "@/common/dto/pagination.dto";

export class SectorProjectsDto {
  @ApiProperty({
    example: "4r22v7ui-ml09-497e-98d7-4fred4a2e45d8",
    description: "Unique ID of the project",
  })
  @IsString()
  id!: string;

  @ApiProperty({
    example: "7f6468ba-80b7-47cc-bd7b-a1ad92e98ab8",
    description: "ID of the proponent associated with the project",
  })
  @IsString()
  proponent_id!: string;

  @ApiProperty({
    example: "Agricultural Irrigation System",
    description: "Title of the project",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    example: "732555",
    description: "Budget of the project as a string",
  })
  @IsString()
  budget!: string;

  @ApiProperty({
    example: ProjectStatus.INPROGRESS,
    enum: ProjectStatus,
    description: "Current status of the project",
  })
  @IsEnum(ProjectStatus)
  status!: ProjectStatus;

  @ApiProperty({
    example: "2027-01-15T10:13:16.651Z",
    description: "Date when the project was created",
  })
  @IsDate()
  @Type(() => Date)
  created_at!: Date;

  @ApiProperty({
    example: "2027-01-20T08:00:00.000Z",
    description: "Date when the project was last updated",
  })
  @IsDate()
  @Type(() => Date)
  updated_at!: Date;

  @ApiProperty({
    example: "Agriculture",
    description: "Sector the project belongs to",
  })
  @IsString()
  sector!: string;

  @ApiProperty({
    description: "Meta evaluation details including overall success rate",
    type: () => ({
      overall_success_rate: 85,
    }),
    nullable: true,
  })
  @ValidateNested()
  @Type(() => Object)
  meta_evaluation!: {
    overall_success_rate: number;
  } | null;
}

export class SectorAnalyticsDto {
  @ApiProperty({
    example: "Agriculture",
    description: "Sector name",
  })
  @IsString()
  sector!: string;

  @ApiProperty({
    type: () => [Object],
    required: false,
    description: "List of projects under this sector",
  })
  @IsArray()
  projects?: PaginatedResponseDto<SectorProjectsDto>;

  @ApiProperty({
    example: 25,
    description: "Total number of projects in this sector",
  })
  @IsNumber()
  total_projects!: number;

  @ApiProperty({
    example: 1500000,
    description: "Average budget of projects in this sector",
  })
  @IsNumber()
  average_budget!: number | null;

  @ApiProperty({
    example: 82.5,
    description: "Average success score of evaluated projects in this sector",
  })
  @IsNumber()
  average_success_rate!: number | null;
}

export class ReportsAnalyticsDto {
  @ApiProperty({
    example: 300,
    description: "Total number of projects in the system",
  })
  @IsNumber()
  total_projects!: number;

  @ApiProperty({
    example: 247,
    description: "Number of evaluated projects",
  })
  @IsNumber()
  evaluated_projects!: number;

  @ApiProperty({
    example: 217,
    description: "Number of successful projects (>=75)",
  })
  @IsNumber()
  successful_projects!: number;

  @ApiProperty({
    example: 87.9,
    description:
      "Overall success rate calculated as (successful / evaluated) * 100",
  })
  @IsNumber()
  average_success_rate!: number | null;

  @ApiProperty({
    type: () => [SectorAnalyticsDto],
    description: "Analytics grouped by sector",
  })
  @IsArray()
  sectors!: SectorAnalyticsDto[];
}

export class GetSectorAnalyticsQueryDto {
  @ApiPropertyOptional({
    description: "Page number",
    example: 1,
    default: 1,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    description: "Number of projects per page (maximum 5)",
    example: 5,
    default: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  limit: number = 5;
}
