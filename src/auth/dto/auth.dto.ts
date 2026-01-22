import { IsEmail, IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class AuthPayloadDto {
  @ApiProperty({
    description: "User's registered email address",
    example: "test.admin@mail.com",
    format: "email",
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "User's password",
    example: "admin123",
    minLength: 8,
    format: "password",
  })
  @IsString()
  @MinLength(8)
  password!: string;
}
