import { ProjectStatus } from "@/generated/prisma/enums";
import {
  IsString,
  IsUUID,
  IsEnum,
  IsInt,
  IsOptional,
  Min,
  Max,
} from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";

export class ProjectDto {
  @IsUUID("4")
  proponent_id!: string;

  @IsString()
  project_title!: string;

  @IsEnum(ProjectStatus)
  status!: ProjectStatus;

  @IsString()
  budget!: string;

  @IsString()
  sector!: string;
}

export class GetProjectsQueryDto {
  @ApiPropertyOptional({
    enum: ProjectStatus,
    description: "Filter by project status",
    example: "INPROGRESS",
  })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiPropertyOptional({
    description: "Filter by proponent UUID",
    example: "770e8400-e29b-41d4-a716-446655440002",
  })
  @IsOptional()
  @IsString()
  proponent_id?: string;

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
    description: "Number of items per page (maximum 5)",
    example: 5,
    default: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  limit: number = 5;

  @ApiPropertyOptional({
    enum: ["minimal"],
    description:
      "Response format: 'minimal' returns id, project_title, proponent_name and created_at only",
    example: "minimal",
  })
  @IsOptional()
  @IsString()
  view?: string;

  @ApiPropertyOptional({
    description: "Search term to filter projects by title or proponent name",
    example: "renewable",
  })
  @IsOptional()
  @IsString()
  search?: string;
}
