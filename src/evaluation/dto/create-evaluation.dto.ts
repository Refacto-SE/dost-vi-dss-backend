import { IsUUID, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateEvaluationDto {
  @ApiProperty({
    description: "UUID of the project to evaluate",
    example: "550e8400-e29b-41d4-a716-446655440000",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  project_id!: string;

  @ApiProperty({
    description: "UUID of the evaluator (user performing the evaluation)",
    example: "660e8400-e29b-41d4-a716-446655440001",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  evaluator_id!: string;
}
