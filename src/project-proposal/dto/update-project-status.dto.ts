import { ProjectStatus } from "@/generated/prisma/enums";
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from "class-validator";

export class UpdateProjectStatusDto {
  @IsEnum(ProjectStatus)
  @IsNotEmpty()
  status!: ProjectStatus;

  @IsOptional()
  @Min(0)
  @Max(100)
  @IsNumber()
  repayment_rate?: number | null;
}
