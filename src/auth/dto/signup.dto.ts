import { IsEmail, IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class SignupPayloadDto {
  @ApiProperty({
    description: "Full name of the user",
    example: "Juan Dela Cruz",
    minLength: 1,
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: "Email address for user account and authentication",
    example: "juan.delacruz@dost.gov.ph",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "Password for account (minimum 8 characters)",
    example: "SecureP@ss123",
    minLength: 8,
    format: "password",
  })
  @IsString()
  @MinLength(8)
  password!: string;
}
