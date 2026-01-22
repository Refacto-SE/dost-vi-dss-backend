import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsOptional } from "class-validator";

/**
 * DTO for creating a project
 * Minimal data required - most fields extracted by ML Service from uploaded documents
 */
export class CreateProjectProposalDto {
  @ApiProperty({
    description:
      "Optional project title (will be auto-extracted from uploaded documents if not provided)",
    example: "Community-Based Aquaculture Development Project",
    required: false,
  })
  @IsString()
  @IsOptional()
  project_title?: string;

  @ApiProperty({
    description:
      "Optional sector classification (will be auto-extracted if not provided)",
    example: "Agriculture",
    required: false,
    enum: [
      "Agriculture",
      "Technology",
      "Healthcare",
      "Manufacturing",
      "Services",
      "Education",
    ],
  })
  @IsString()
  @IsOptional()
  sector?: string;
}
