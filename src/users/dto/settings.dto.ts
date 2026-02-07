import { IsNotEmpty, MinLength } from "class-validator";

export class ChangePasswordDto {
  @IsNotEmpty()
  current_password!: string;

  @IsNotEmpty()
  @MinLength(8)
  new_password!: string;
}

export class ChangeProfileInfo {
  @IsNotEmpty()
  new_name!: string;

  @IsNotEmpty()
  new_email!: string;

  @IsNotEmpty()
  new_department!: string;

  @IsNotEmpty()
  new_position!: string;
}
