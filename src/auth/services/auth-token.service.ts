import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { User } from "@/generated/prisma/client";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";

export type AuthTokens = {
  access_token: string;
  refresh_token?: string;
  password_change_required: boolean;
};

@Injectable()
export class AuthTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async issueTokens(
    user: Omit<User, "password_hash">,
    options?: { includeRefreshToken?: boolean; sessionId?: string },
  ): Promise<AuthTokens> {
    const includeRefreshToken = options?.includeRefreshToken ?? true;
    const tokenScope = user.password_must_change
      ? "password_change_only"
      : "full_access";

    const payload = {
      [AUTH_CONSTANTS.JWT_SUBJECT_KEY]: user.id,
      [AUTH_CONSTANTS.JWT_EMAIL_KEY]: user.email,
      name: user.name,
      [AUTH_CONSTANTS.JWT_ROLE_KEY]: user.role,
      token_scope: tokenScope,
      ...(options?.sessionId ? { sid: options.sessionId } : {}),
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_ACCESS_SECRET"),
      expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
    });

    const refresh_token = includeRefreshToken
      ? await this.jwtService.signAsync(payload, {
          secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
          expiresIn: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY,
        })
      : undefined;

    return {
      access_token,
      refresh_token,
      password_change_required: user.password_must_change,
    };
  }
}
