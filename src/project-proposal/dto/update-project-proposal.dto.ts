import { PartialType } from "@nestjs/mapped-types";
import { CreateProjectProposalDto } from "@/project-proposal/dto";
import { IsString, IsOptional, IsEnum } from "class-validator";
import { ProjectStatus } from "src/generated/prisma/enums";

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
  duration?: string;

  @IsString()
  @IsOptional()
  sector?: string;

  @IsEnum(ProjectStatus)
  @IsOptional()
  status?: ProjectStatus;
}
