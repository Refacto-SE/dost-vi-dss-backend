import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";
import {
  ALL_IMPACT_LEVELS,
  ImpactLevelType,
  IMPACT_LEVEL,
} from "../../common/constants";

// Legacy export for backward compatibility
export const IMPACT_LEVEL_VALUES = ALL_IMPACT_LEVELS;
export type ImpactLevel = ImpactLevelType;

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
    example: IMPACT_LEVEL.HIGH,
    description: "Updated impact level",
    enum: ALL_IMPACT_LEVELS,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @IsIn(IMPACT_LEVEL_VALUES)
  impact_level?: ImpactLevel;
}
