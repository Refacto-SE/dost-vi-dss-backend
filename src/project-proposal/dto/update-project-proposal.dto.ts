import { PartialType } from "@nestjs/mapped-types";
import { CreateProjectProposalDto } from "@/project-proposal/dto/create-project-proposal.dto";
import {
  IsString,
  IsOptional,
  IsUUID,
  IsNumber,
  IsInt,
  IsEnum,
  Min,
  Max,
} from "class-validator";
import { ProjectStatus } from "src/generated/prisma/enums";

export class UpdateProjectProposalDto extends PartialType(
  CreateProjectProposalDto,
) {
  @IsUUID()
  @IsOptional()
  proponent_id?: string;

  @IsString()
  @IsOptional()
  project_title?: string;

  @IsNumber()
  @IsOptional()
  budget?: number;

  @IsInt()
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
