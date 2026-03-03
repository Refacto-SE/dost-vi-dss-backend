import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";

export const IMPACT_LEVEL_VALUES = [
  "Critical Impact",
  "High Impact",
  "Medium Impact",
  "Low Impact",
] as const;

export type ImpactLevel = (typeof IMPACT_LEVEL_VALUES)[number];

export class UpdateRecommendationDto {
  @ApiProperty({
    required: false,
    example: "Strengthen financial controls",
    description: "Updated recommendation title",
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiProperty({
    required: false,
    example: "Establish monthly cashflow tracking with variance analysis.",
    description: "Updated recommendation description",
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;

  @ApiProperty({
    required: false,
    example: "High Impact",
    description: "Updated impact level",
    enum: IMPACT_LEVEL_VALUES,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @IsIn(IMPACT_LEVEL_VALUES)
  impact_level?: ImpactLevel;
}
