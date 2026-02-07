import { IsNotEmpty, MinLength } from "class-validator";

export class ChangePasswordDto {
  @IsNotEmpty()
  currentPassword!: string;

  @IsNotEmpty()
  @MinLength(8)
  newPassword!: string;
}

export class ChangeProfileInfo {
  @IsNotEmpty()
  newName!: string;

  @IsNotEmpty()
  newEmail!: string;

  @IsNotEmpty()
  newDepartment!: string;

  @IsNotEmpty()
  newPosition!: string;
}
