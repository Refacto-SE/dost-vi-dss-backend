import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { JwtPayload } from "@/auth/interfaces/jwt-payload.interface";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(
  Strategy,
  "jwt-refresh",
) {
  constructor(configService: ConfigService) {
    const jwtRefreshSecret = configService.get<string>("JWT_REFRESH_SECRET");

    if (!jwtRefreshSecret) {
      throw new Error(
        "JWT_REFRESH_SECRET is not defined in environment variables",
      );
    }

    super({
      jwtFromRequest: (req: Request): string | null => {
        // Extract refresh token from HttpOnly cookie
        if (req && req.cookies) {
          const token = req.cookies[AUTH_CONSTANTS.COOKIE_NAME] as
            | string
            | undefined;
          return token ?? null;
        }
        return null;
      },
      secretOrKey: jwtRefreshSecret,
      passReqToCallback: true,
    });
  }

  validate(
    req: Request,
    payload: JwtPayload,
  ): { sub: string; email: string; refreshToken: string | undefined } {
    // Extract refresh token from cookie
    const refreshToken = req.cookies?.[AUTH_CONSTANTS.COOKIE_NAME] as
      | string
      | undefined;

    return {
      ...payload,
      refreshToken,
    };
  }
}
