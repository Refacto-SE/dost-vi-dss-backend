import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtPayload } from "@/auth/interfaces/jwt-payload.interface";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";
import { UserStatus } from "@/generated/prisma/enums";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
    private authService: AuthService,
  ) {
    const jwtSecret = configService.get<string>("JWT_ACCESS_SECRET");

    if (!jwtSecret) {
      throw new Error(
        "JWT_ACCESS_SECRET is not defined in environment variables",
      );
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
    });
  }

  async validate(payload: JwtPayload) {
    // Fetch full user from database to ensure we have all current details
    const user = await this.usersService.findOneById(payload.sub);

    if (!user) {
      return null;
    }

    if (user.status === UserStatus.EXPIRED) {
      if (user.refresh_token != null) {
        await this.authService.logout(user.id);
      }
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (
      user.password_must_change &&
      user.password_change_deadline_at &&
      user.password_change_deadline_at < new Date()
    ) {
      await this.authService.updateUserStatus(user.id, UserStatus.EXPIRED);
      await this.authService.logout(user.id);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (user.status === UserStatus.DEACTIVATED) {
      if (user.refresh_token != null) {
        await this.authService.logout(user.id);
      }
      throw new UnauthorizedException(
        "Your account has been deactivated. Please contact admin.",
      );
    }

    const tokenScope =
      payload.token_scope === "password_change_only"
        ? "password_change_only"
        : "full_access";

    // Strip sensitive storage fields but keep password_must_change for guard enforcement
    const {
      password_hash: _password_hash,
      refresh_token: _refresh_token,
      password_change_deadline_at: _password_change_deadline_at,
      temporary_password_issued_at: _temporary_password_issued_at,
      ...safeUser
    } = user;

    return {
      ...safeUser,
      token_scope: tokenScope,
    };
  }
}
