import { IsEmail, IsString } from "class-validator";

export class SignupPayloadDto {
  @IsString()
  name: string;
  @IsEmail()
  email: string;
  @IsString()
  password: string;
}
