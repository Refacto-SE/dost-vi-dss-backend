import { Project } from "@/generated/prisma/client";
import { IsArray, IsNumber, IsString } from "class-validator";

export class SectorAnalyticsDTO {
  @IsString()
  sector!: string;

  @IsArray()
  projects?: Project[];

  @IsNumber()
  total_projects!: number;

  @IsNumber()
  average_budget!: number;

  @IsNumber()
  average_success_rate!: number;
}

export class ReportsAnalyticsDTO {
  @IsNumber()
  total_projects!: number;

  @IsNumber()
  average_success_rate!: number;

  @IsArray()
  sectors!: SectorAnalyticsDTO[];
}
