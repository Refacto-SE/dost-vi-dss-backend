import { ApiProperty } from "@nestjs/swagger";
import { IsEnum } from "class-validator";
import { SuccessLabel } from "@/generated/prisma/enums";

export class SubmitEvaluationFeedbackDto {
  // Aspect labels
  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.High,
    description: "Marketing aspect label",
  })
  @IsEnum(SuccessLabel)
  marketing_label!: SuccessLabel;

  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.Medium,
    description: "Technological aspect label",
  })
  @IsEnum(SuccessLabel)
  technological_label!: SuccessLabel;

  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.High,
    description: "Financial aspect label",
  })
  @IsEnum(SuccessLabel)
  financial_label!: SuccessLabel;

  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.High,
    description: "Management aspect label",
  })
  @IsEnum(SuccessLabel)
  management_label!: SuccessLabel;

  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.High,
    description: "Socio-economic aspect label",
  })
  @IsEnum(SuccessLabel)
  socio_economic_label!: SuccessLabel;

  @ApiProperty({
    enum: SuccessLabel,
    example: SuccessLabel.Medium,
    description: "Environmental aspect label",
  })
  @IsEnum(SuccessLabel)
  environmental_label!: SuccessLabel;
}
