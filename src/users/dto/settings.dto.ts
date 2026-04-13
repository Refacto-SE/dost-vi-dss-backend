import { IsNotEmpty, IsOptional, MinLength, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UserProfileInfoDto {
  @ApiProperty({
    example: "John Doe",
    description: "Full name of the user",
  })
  name!: string;

  @ApiProperty({
    example: "john.doe@test.com",
    description: "User email address",
  })
  email!: string;

  @ApiProperty({
    example: "Head Office",
    description: "Office location of the user",
    nullable: true,
  })
  office!: string;

  @ApiProperty({
    example: "Senior Evaluator",
    description: "User position or job title",
    nullable: true,
  })
  position!: string;

  @ApiProperty({
    example: true,
    description:
      "Indicates whether this is the user's first login and the app tour should be shown",
  })
  is_first_login!: boolean;
}

export class ChangePasswordDto {
  @ApiProperty({
    example: "oldPassword123",
    description: "The user's current password",
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  current_password!: string;

  @ApiProperty({
    example: "newSecurePassword123",
    description: "The new password (minimum 8 characters)",
    minLength: 8,
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  new_password!: string;
}

export class ChangeProfileInfoDto {
  @ApiProperty({ required: false, example: "John Doe" })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  new_name?: string;

  @ApiProperty({ required: false, example: "DOST Regional Office VI" })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  new_office?: string;

  @ApiProperty({ required: false, example: "Adviser" })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  new_position?: string;
}
