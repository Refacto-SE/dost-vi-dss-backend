import {
  IsEmail,
  IsEnum,
  IsString,
  MinLength,
  IsNotEmpty,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { Role } from "@/generated/prisma/enums";

export class SignupPayloadDto {
  @ApiProperty({
    description: "Full name of the user",
    example: "Juan Dela Cruz",
    minLength: 1,
  })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: "Email address for user account and authentication",
    example: "juan.delacruz@dost.gov.ph",
    format: "email",
  })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({
    description: "Password for account (minimum 8 characters)",
    example: "SecureP@ss123",
    minLength: 8,
    format: "password",
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;

  @ApiProperty({
    description: "User role - defines access level and permissions",
    enum: Role,
    example: "EVALUATOR",
  })
  @IsEnum(Role, { message: "Role must be either ADMIN or EVALUATOR" })
  @IsNotEmpty()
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
