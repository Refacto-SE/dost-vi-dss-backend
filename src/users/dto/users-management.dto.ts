import { Role, UserStatus } from "@/generated/prisma/enums";
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MinLength,
  IsInt,
  Min,
} from "class-validator";

export class UsersSummaryDto {
  @IsInt()
  @Min(0)
  total_users!: number;

  @IsInt()
  @Min(0)
  total_administrators!: number;

  @IsInt()
  @Min(0)
  total_evaluators!: number;

  @IsInt()
  @Min(0)
  total_evaluations!: number;
}

export class AllUsersDto {
  @IsNotEmpty()
  @IsString()
  id!: string;

  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @IsEnum(Role)
  role!: Role;

  @IsNotEmpty()
  @IsEnum(UserStatus)
  status!: UserStatus;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  evaluation_count!: number;
}

export class CreateUserDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @MinLength(8)
  password!: string;

  @IsNotEmpty()
  @IsEnum(Role)
  role!: Role;
}
