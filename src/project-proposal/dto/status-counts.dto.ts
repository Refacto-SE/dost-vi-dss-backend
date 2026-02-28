import { IsNumber } from "class-validator";

export class StatusCountsDto {
  @IsNumber()
  INPROGRESS!: number;
  @IsNumber()
  GRADUATED!: number;
  @IsNumber()
  TERMINATED!: number;
  @IsNumber()
  WITHDRAWN!: number;
}
