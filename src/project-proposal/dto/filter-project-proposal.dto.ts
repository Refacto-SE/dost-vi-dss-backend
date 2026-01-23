import { IsOptional, IsString, IsNumberString } from "class-validator";

export class FilterProjectProposalDto {
  @IsOptional()
  @IsString()
  dateFrom?: string;

  @IsOptional()
  @IsString()
  dateTo?: string;

  @IsOptional()
  @IsString()
  sector?: string;

  @IsOptional()
  @IsNumberString()
  minSuccessRate?: string;

  @IsOptional()
  @IsNumberString()
  maxSuccessRate?: string;
}
