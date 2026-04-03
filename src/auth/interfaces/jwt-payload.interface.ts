import { Role } from "src/generated/prisma/enums";

export type JwtTokenScope = "full_access" | "password_change_only";

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: Role;
  token_scope?: JwtTokenScope;
}
