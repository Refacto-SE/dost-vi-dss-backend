import { Role } from "@/generated/prisma/enums";

export type JwtTokenScope = "full_access" | "password_change_only";

export class JwtPayloadDto {
  sub!: string;
  email!: string;
  name!: string;
  role!: Role;
  token_scope?: JwtTokenScope;
  sid?: string;
}

export class JwtRefreshPayloadDto {
  sub!: string;
  email!: string;
  name!: string;
  role!: string;
  token_scope?: JwtTokenScope;
  sid?: string;
  iat!: number;
  exp!: number;
  refreshToken?: string;
}
