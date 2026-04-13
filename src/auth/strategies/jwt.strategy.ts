import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtPayloadDto } from "@/auth/dto/jwt-payload.dto";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";
import { UserStatus } from "@/generated/prisma/enums";
import { AuthSessionService } from "@/auth/services/auth-session.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
    private authService: AuthService,
    private authSessionService: AuthSessionService,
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

  async validate(payload: JwtPayloadDto) {
    // Fetch full user from database to ensure we have all current details
    const user = await this.usersService.findOneById(payload.sub);

    if (!user) {
      return null;
    }

    if (user.status === UserStatus.EXPIRED) {
      await this.authService.logout(user.id, payload.sid);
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
      await this.authService.logout(user.id, payload.sid);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (user.status === UserStatus.DEACTIVATED) {
      await this.authService.logout(user.id, payload.sid);
      throw new UnauthorizedException(
        "Your account has been deactivated. Please contact admin.",
      );
    }

    if (payload.sid) {
      const session = await this.authSessionService.findActiveSession(
        payload.sid,
        user.id,
      );

      if (!session) {
        throw new UnauthorizedException("Session is no longer valid");
      }
    }

    const tokenScope =
      payload.token_scope === "password_change_only"
        ? "password_change_only"
        : "full_access";

    // Strip sensitive storage fields but keep password_must_change for guard enforcement
    const {
      password_hash: _password_hash,
      password_change_deadline_at: _password_change_deadline_at,
      temporary_password_issued_at: _temporary_password_issued_at,
      ...safeUser
    } = user;

    return {
      ...safeUser,
      token_scope: tokenScope,
      sid: payload.sid,
    };
  }
}
