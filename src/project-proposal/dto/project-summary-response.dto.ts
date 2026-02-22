import { ApiProperty } from "@nestjs/swagger";

export class ProjectSummaryResponseDto {
  @ApiProperty({
    description: "Unique identifier for the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  id!: string;

  @ApiProperty({
    description: "Title of the project proposal",
    example: "Updated Community Aquaculture Project",
  })
  project_title!: string;

  @ApiProperty({
    description: "Name of the proponent organization",
    example: "Updated Farmers Association",
  })
  proponent_name!: string;

  @ApiProperty({
    description: "Total project budget in PHP",
    example: "950000",
  })
  budget!: string;

  @ApiProperty({
    description: "Industry sector classification",
    example: "Agriculture",
  })
  sector!: string;

  @ApiProperty({
    description: "Date when project analysis/evaluation occurred",
    example: "2026-02-03T10:00:00.000Z",
    nullable: true,
  })
  analysis_date!: Date | null;
}
