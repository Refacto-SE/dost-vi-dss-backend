import { ProjectStatus } from "@/generated/prisma/enums";
import { IsString, IsUUID } from "class-validator";

export class ProjectDto {
  @IsUUID("4")
  proponent_id!: string;

  @IsString()
  project_title!: string;

  @IsString()
  status!: ProjectStatus;

  @IsString()
  budget!: string;

  @IsString()
  duration!: string;

  @IsString()
  sector!: string;
}
