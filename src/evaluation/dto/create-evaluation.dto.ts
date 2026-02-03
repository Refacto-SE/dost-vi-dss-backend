import { IsUUID, IsNotEmpty, IsString } from "class-validator";

export class CreateEvaluationDto {
  @IsUUID()
  @IsNotEmpty()
  evaluator_id!: string;

  @IsString()
  @IsNotEmpty()
  proposal_storage_path!: string;

  @IsString()
  @IsNotEmpty()
  tna_storage_path!: string;
}
