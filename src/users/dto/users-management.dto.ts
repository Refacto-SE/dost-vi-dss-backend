import { Role, UserStatus } from "@/generated/prisma/enums";
import { IsEmail, IsEnum, IsNotEmpty, MinLength } from "class-validator";

export class UsersSummaryDto {
  totalUsers!: number;
  totalAdministrators!: number;
  totalEvaluators!: number;
  totalEvaluations!: number;
}

export class AllUsersDto {
  id!: string;
  name!: string;
  email!: string;
  role!: Role;
  status!: UserStatus;
  evaluation_count!: number;
}

export class CreateUserDto {
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @MinLength(6)
  password!: string;

  @IsEnum(Role)
  role!: Role;
}
