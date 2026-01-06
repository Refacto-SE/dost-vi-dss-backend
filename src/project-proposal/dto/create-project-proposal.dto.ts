import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsEnum,
  IsOptional,
} from "class-validator";
import { ProjectStatus } from "src/generated/prisma/enums";

export class CreateProjectProposalDto {
  @IsUUID()
  @IsNotEmpty()
  proponent_id!: string;

  @IsString()
  @IsNotEmpty()
  project_title!: string;

  @IsEnum(ProjectStatus)
  @IsOptional()
  status?: ProjectStatus;

  @IsString()
  @IsOptional()
  prediction_summary?: string;
}
