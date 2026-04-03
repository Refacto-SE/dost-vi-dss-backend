import { SetMetadata } from "@nestjs/common";

export const ALLOW_TEMP_PASSWORD_TOKEN_KEY = "allowTempPasswordToken";

export const AllowTempPasswordToken = () =>
  SetMetadata(ALLOW_TEMP_PASSWORD_TOKEN_KEY, true);
