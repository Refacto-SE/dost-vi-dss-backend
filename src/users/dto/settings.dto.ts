import {
  IsNotEmpty,
  IsOptional,
  MinLength,
  IsEmail,
  IsString,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ChangePasswordDto {
  @ApiProperty({
    example: "oldPassword123",
    description: "The user's current password",
  })
  @IsNotEmpty()
  @MinLength(8)
  current_password!: string;

  @ApiProperty({
    example: "newSecurePassword123",
    description: "The new password (minimum 8 characters)",
    minLength: 8,
  })
  @IsNotEmpty()
  @MinLength(8)
  new_password!: string;
}

export class ChangeProfileInfoDto {
  @ApiPropertyOptional({
    example: "John Doe",
    description: "New full name of the user",
  })
  @IsOptional()
  @IsString()
  new_name?: string;

  @ApiPropertyOptional({
    example: "john.doe@email.com",
    description: "New email address",
  })
  @IsOptional()
  @IsEmail()
  new_email?: string;

  @ApiPropertyOptional({
    example: "IT Department",
    description: "New department name",
  })
  @IsOptional()
  @IsString()
  new_department?: string;

  @ApiPropertyOptional({
    example: "Senior Evaluator",
    description: "New job position",
  })
  @IsOptional()
  @IsString()
  new_position?: string;
}
