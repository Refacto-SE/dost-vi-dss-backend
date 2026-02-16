import { IsString } from "class-validator";

export class ProponentDto {
  @IsString()
  name!: string;

  @IsString()
  email!: string;

  @IsString()
  contact_number!: string;

  @IsString()
  address!: string;
}
