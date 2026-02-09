import { Project } from "@/generated/prisma/client";
import { IsArray, IsNumber, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class SectorAnalyticsDTO {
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
  projects?: Project[];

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
  average_budget!: number;

  @ApiProperty({
    example: 82.5,
    description: "Average success score of evaluated projects in this sector",
  })
  @IsNumber()
  average_success_rate!: number;
}

export class ReportsAnalyticsDTO {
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
  overall_success_rate!: number;

  @ApiProperty({
    type: () => [SectorAnalyticsDTO],
    description: "Analytics grouped by sector",
  })
  @IsArray()
  sectors!: SectorAnalyticsDTO[];
}
