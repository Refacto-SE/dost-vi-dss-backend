import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsString, IsUUID } from "class-validator";

export class RecommendationRecordDto {
  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440111",
    description: "Recommendation UUID",
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440222",
    description: "Associated evaluation UUID",
  })
  @IsUUID()
  evaluation_id!: string;

  @ApiProperty({
    example: "Financial",
    description: "Recommendation category",
  })
  @IsString()
  category!: string;

  @ApiProperty({
    example: "High Impact",
    description: "Recommendation impact level",
  })
  @IsString()
  impact_level!: string;

  @ApiProperty({
    example: "Strengthen financial controls",
    description: "Recommendation title",
  })
  @IsString()
  title!: string;

  @ApiProperty({
    example: "Establish monthly cashflow tracking with variance analysis.",
    description: "Recommendation details",
  })
  @IsString()
  description!: string;

  @ApiProperty({
    example: 1,
    description: "Global display order of this recommendation",
  })
  @IsInt()
  display_order!: number;
}
