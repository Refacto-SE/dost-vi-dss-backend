import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsDate, IsNumber, IsString } from "class-validator";

/**
 * Minimal project data for dropdowns and lists
 * Contains only essential fields: id, title, proponent name, and date
 */
export class ProjectMinimalDto {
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
    description: "Timestamp when project was created",
    example: "2026-01-15T10:30:00.000Z",
  })
  @Type(() => Date)
  @IsDate()
  created_at!: Date;

  @ApiProperty({
    description: "Overall success rate from meta-evaluation (0-100%)",
    example: 85.5,
  })
  @IsNumber()
  overall_success_rate!: number;

  @ApiProperty({
    description: "Overall confidence level from meta-evaluation (0-100%)",
    example: 92.0,
  })
  @IsNumber()
  overall_confidence!: number;

  @ApiProperty({
    description: "Sector of the project",
    example: "Agriculture",
  })
  @IsString()
  sector!: string;
}
