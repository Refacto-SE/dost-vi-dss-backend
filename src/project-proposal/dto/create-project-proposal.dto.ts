import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsEnum,
  IsOptional,
  IsNumber,
  IsPositive,
  IsInt,
  Min,
  Max,
} from "class-validator";
import { ProjectStatus } from "src/generated/prisma/enums";

export class CreateProjectProposalDto {
  @IsUUID()
  @IsNotEmpty()
  proponent_id!: string;

  @IsString()
  @IsNotEmpty()
  project_title!: string;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  budget?: number;

  @IsInt()
  @IsPositive()
  @IsOptional()
  duration_months?: number;

  @IsString()
  @IsOptional()
  sector?: string;

  @IsEnum(ProjectStatus)
  @IsOptional()
  status?: ProjectStatus;

  @IsString()
  @IsOptional()
  prediction_summary?: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  overall_success_score?: number;
}
