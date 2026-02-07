import { IsNotEmpty, IsOptional, MinLength } from "class-validator";

export class ChangePasswordDto {
  @IsNotEmpty()
  current_password!: string;

  @IsNotEmpty()
  @MinLength(8)
  new_password!: string;
}

export class ChangeProfileInfo {
  @IsOptional()
  new_name!: string;

  @IsOptional()
  new_email!: string;

  @IsOptional()
  new_department!: string;

  @IsOptional()
  new_position!: string;
}
