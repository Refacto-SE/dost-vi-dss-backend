import { IsUUID, IsNotEmpty, IsString } from "class-validator";

export class CreateEvaluationDto {
  @IsUUID()
  @IsNotEmpty()
  evaluator_id!: string;

  @IsString()
  @IsNotEmpty()
  proposal_file_token!: string;

  @IsString()
  @IsNotEmpty()
  tna_file_token!: string;
}
