import { PartialType } from "@nestjs/mapped-types";
import { CreateProjectProposalDto } from "@/project-proposal/dto";
import {
  IsString,
  IsOptional,
  IsEnum,
  Min,
  Max,
  IsNumber,
} from "class-validator";
import { ProjectStatus } from "@/generated/prisma/enums";

export class UpdateProjectProposalDto extends PartialType(
  CreateProjectProposalDto,
) {
  @IsString()
  @IsOptional()
  project_title?: string;

  @IsString()
  @IsOptional()
  budget?: string;

  @IsString()
  @IsOptional()
  sector?: string;

  @IsEnum(ProjectStatus)
  @IsOptional()
  status?: ProjectStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  repayment_rate?: number | null;
}
