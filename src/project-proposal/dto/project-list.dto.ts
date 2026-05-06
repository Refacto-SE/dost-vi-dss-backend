import { ApiProperty } from "@nestjs/swagger";
import { ProjectStatus } from "@/generated/prisma/enums";
import {
  IsDate,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * Project list data for /projects endpoint
 * Contains essential fields for displaying projects in a list/table view
 */
export class ProjectListDto {
  @ApiProperty({
    description: "Unique identifier for the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsString()
  id!: string;

  @ApiProperty({
    description: "Title of the project proposal",
    example: "Community-Based Aquaculture Development Project",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    description: "Name of the proponent organization",
    example: "Rural Development Cooperative",
  })
  @IsString()
  proponent_name!: string;

  @ApiProperty({
    description: "Industry sector classification",
    example: "Agriculture",
  })
  @IsString()
  sector!: string;

  @ApiProperty({
    description: "Total project budget in PHP",
    example: "850000",
  })
  @IsString()
  budget!: string;

  @ApiProperty({
    description: "Overall success rate from meta-evaluation (0-100%)",
    example: 85.5,
    nullable: true,
  })
  @IsOptional()
  @IsNumber()
  overall_success_rate!: number | null;

  @ApiProperty({
    description: "Human-readable status label from the meta-evaluation",
    example: "Likely Successful",
    nullable: true,
  })
  @IsOptional()
  @IsString()
  status_label!: string | null;

  @ApiProperty({
    description: "Timestamp when project was last updated",
    example: "2026-01-20T14:30:00.000Z",
  })
  @Type(() => Date)
  @IsDate()
  last_updated!: Date;

  @ApiProperty({
    description: "Current status of the project",
    enum: ProjectStatus,
    example: "INPROGRESS",
  })
  @IsEnum(ProjectStatus)
  status!: ProjectStatus;
}
