import { IsUUID, IsNotEmpty } from "class-validator";

export class CreateEvaluationDto {
  @IsUUID()
  @IsNotEmpty()
  project_id!: string;

  @IsUUID()
  @IsNotEmpty()
  evaluator_id!: string;
}
