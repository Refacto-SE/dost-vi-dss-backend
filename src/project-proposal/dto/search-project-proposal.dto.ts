import { IsOptional, IsString } from "class-validator";

export class SearchProjectProposalDto {
  @IsOptional()
  @IsString()
  query?: string;
}
