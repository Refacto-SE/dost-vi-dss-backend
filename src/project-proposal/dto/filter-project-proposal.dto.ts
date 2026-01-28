import {
  IsOptional,
  IsString,
  IsDateString,
  IsNumber,
  Min,
  Max,
  Validate,
} from "class-validator";
import { Transform, TransformFnParams } from "class-transformer";
import {
  DateRangeValidConstraint,
  MinLessThanMaxConstraint,
} from "@/project-proposal/validators/filter-project.validator";

export class FilterProjectProposalDto {
  @IsOptional()
  @IsDateString()
  @Transform(({ value }: TransformFnParams): string | undefined =>
    value === "" ? undefined : value,
  )
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  @Transform(({ value }: TransformFnParams): string | undefined =>
    value === "" ? undefined : value,
  )
  @Validate(DateRangeValidConstraint)
  dateTo?: string;

  @IsOptional()
  @Transform(({ value }: TransformFnParams): string | undefined =>
    value === "" ? undefined : value,
  )
  @IsString()
  sector?: string;

  @IsOptional()
  @Transform(({ value }: TransformFnParams): number | undefined =>
    value === "" ? undefined : Number(value),
  )
  @IsNumber()
  @Min(0)
  @Max(100)
  minSuccessRate?: number;

  @IsOptional()
  @Transform(({ value }: TransformFnParams): number | undefined =>
    value === "" ? undefined : Number(value),
  )
  @IsNumber()
  @Min(0)
  @Max(100)
  @Validate(MinLessThanMaxConstraint)
  maxSuccessRate?: number;
}
