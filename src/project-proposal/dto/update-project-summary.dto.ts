import { IsString, IsOptional, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UpdateProjectSummaryDto {
  @ApiProperty({
    description: "Optional project title update",
    example: "Updated Community Aquaculture Project",
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  project_title?: string;

  @ApiProperty({
    description: "Optional proponent name update",
    example: "Updated Farmers Association",
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  proponent_name?: string;

  @ApiProperty({
    description: "Optional sector update",
    example: "Agriculture",
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  sector?: string;

  @ApiProperty({
    description: "Optional budget update in PHP",
    example: "950000",
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  budget?: string;
}
