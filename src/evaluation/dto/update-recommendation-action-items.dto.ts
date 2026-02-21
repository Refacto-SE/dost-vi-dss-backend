import { Type } from "class-transformer";
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  ValidateNested,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ActionItemInputDto {
  @ApiProperty({
    example: "Review monthly KPIs",
    description: "Action item description",
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({
    example: 1,
    description: "Display order (must be a positive integer)",
  })
  @IsInt()
  @Min(1)
  display_order!: number;
}

export class UpdateRecommendationActionItemsDto {
  @ApiProperty({
    type: [ActionItemInputDto],
    description:
      "Complete replacement list of action items. Empty array deletes all action items.",
    example: [
      { description: "Review monthly KPIs", display_order: 1 },
      { description: "Update operations SOP", display_order: 2 },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ActionItemInputDto)
  action_items!: ActionItemInputDto[];
}
