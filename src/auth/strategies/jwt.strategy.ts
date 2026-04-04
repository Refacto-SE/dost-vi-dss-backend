import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtPayload } from "@/auth/interfaces/jwt-payload.interface";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";
import { USER_STATUS } from "@/common/constants";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
    private authService: AuthService,
  ) {
    const jwtSecret = configService.get<string>("jwt.accessSecret");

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

    if (user.status === USER_STATUS.EXPIRED) {
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (
      user.password_must_change &&
      user.password_change_deadline_at &&
      user.password_change_deadline_at < new Date()
    ) {
      await this.authService.updateUserStatus(user.id, USER_STATUS.EXPIRED);
      await this.authService.logout(user.id);
      throw new UnauthorizedException(
        "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
      );
    }

    if (user.status === USER_STATUS.DEACTIVATED) {
      if (user.refresh_token != null) {
        await this.authService.logout(user.id);
      }
      throw new UnauthorizedException(
        "Your account has been deactivated. Please contact admin.",
      );
    }

    // Return user without password hash
    const { password_hash: _password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}
