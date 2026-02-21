import { Role, UserStatus } from "@/generated/prisma/enums";
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MinLength,
  IsInt,
  Min,
  IsOptional,
  Max,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class UsersSummaryDto {
  @ApiProperty({
    example: 25,
    description: "Total number of users in the system",
  })
  @IsInt()
  @Min(0)
  total_users!: number;

  @ApiProperty({
    example: 3,
    description: "Total number of administrators",
  })
  @IsInt()
  @Min(0)
  total_administrators!: number;

  @ApiProperty({
    example: 10,
    description: "Total number of evaluators",
  })
  @IsInt()
  @Min(0)
  total_evaluators!: number;

  @ApiProperty({
    example: 120,
    description: "Total number of evaluations conducted",
  })
  @IsInt()
  @Min(0)
  total_evaluations!: number;
}

export class AllUsersDto {
  @ApiProperty({
    example: "660e8400-e29b-41d4-a716-446655440000",
    description: "Unique identifier of the user",
  })
  @IsNotEmpty()
  @IsString()
  id!: string;

  @ApiProperty({
    example: "John Doe",
    description: "Full name of the user",
  })
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiProperty({
    example: "john.doe@email.com",
    description: "User email address",
  })
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @ApiProperty({
    enum: Role,
    example: Role.ADMIN,
    description: "Role assigned to the user",
  })
  @IsNotEmpty()
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({
    enum: UserStatus,
    example: UserStatus.ACTIVE,
    description: "Current status of the user",
  })
  @IsNotEmpty()
  @IsEnum(UserStatus)
  status!: UserStatus;

  @ApiProperty({
    example: 15,
    description: "Number of evaluations assigned to the user",
  })
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  evaluation_count!: number;
}

export class CreateUserDto {
  @ApiProperty({
    example: "Jane Smith",
    description: "Full name of the new user",
  })
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiProperty({
    example: "jane.smith@email.com",
    description: "Email address of the new user",
  })
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: "SecurePassword123",
    description: "Password for the new user (minimum 8 characters)",
    minLength: 8,
  })
  @IsNotEmpty()
  @MinLength(8)
  @IsString()
  password!: string;

  @ApiProperty({
    enum: Role,
    example: Role.EVALUATOR,
    description: "Role assigned to the new user",
  })
  @IsNotEmpty()
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({
    description: "Office location of the user",
    example: "DOST Regional Office VI",
  })
  @IsString()
  @IsNotEmpty()
  office!: string;

  @ApiProperty({
    description: "Position or job title of the user",
    example: "Worker",
  })
  @IsString()
  @IsNotEmpty()
  position!: string;
}

export class UpdateUserStatusDto {
  @ApiProperty({ enum: UserStatus })
  @IsEnum(UserStatus, { message: "Invalid user status value" })
  status!: UserStatus;
}

export class GetUsersQueryDto {
  @ApiPropertyOptional({
    description: "Filter users by name",
    example: "John",
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: "Filter users by email",
    example: "john@mail.com",
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: "Page number",
    example: 1,
    default: 1,
    minimum: 1,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    description: "Number of users per page (max 5)",
    example: 5,
    default: 5,
    minimum: 1,
    maximum: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  limit: number = 5;
}

export class UserWithEvaluationCountDto {
  @ApiProperty({
    example: "5d86a5dc-5a64-40f1-a406-921282927687",
    description: "Unique identifier of the user (UUID)",
  })
  id!: string;

  @ApiProperty({
    example: "Evaluator User",
    description: "Full name of the user",
  })
  name!: string;

  @ApiProperty({
    example: "test.evaluator@mail.com",
    description: "Email address of the user",
  })
  email!: string;

  @ApiProperty({
    example: Role.EVALUATOR,
    enum: Role,
    description: "Role assigned to the user",
  })
  role!: Role;

  @ApiProperty({
    example: UserStatus.ACTIVE,
    enum: UserStatus,
    description: "Current status of the user account",
  })
  status!: UserStatus;

  @ApiProperty({
    example: 3,
    description: "Total number of evaluations performed by the user",
  })
  evaluation_count!: number;
}
