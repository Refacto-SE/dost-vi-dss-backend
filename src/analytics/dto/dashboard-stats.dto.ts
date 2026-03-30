import { ApiProperty } from "@nestjs/swagger";
import {
  IsNumber,
  IsString,
  IsArray,
  Min,
  IsEnum,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { SectionClassification } from "@/generated/prisma/enums";

export class SectionFactorDto {
  @ApiProperty({
    example: "Financial Viability",
    description: "Name of the evaluation factor/section",
  })
  @IsString()
  factor_name!: string;

  @ApiProperty({
    example: "High",
    description: "Classification label for this factor",
    enum: SectionClassification,
  })
  @IsEnum(SectionClassification)
  classification!: SectionClassification;
}

export class DashboardDto {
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
    type: [SectionFactorDto],
    description: "List of evaluation section factors and their scores",
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionFactorDto)
  section_factors!: SectionFactorDto[];
}
