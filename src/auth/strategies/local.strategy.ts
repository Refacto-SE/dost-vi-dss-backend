import { Strategy } from "passport-local";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "@/auth/auth.service";
import { UserStatus } from "@/generated/prisma/enums";

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: "email" });
  }

  async validate(email: string, password: string) {
    const user = await this.authService.validateUser({ email, password });
    if (!user) throw new UnauthorizedException();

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
      if (user.refresh_token) {
        await this.authService.logout(user.id);
      }

      throw new UnauthorizedException(
        "Your account has been deactivated. Please contact admin.",
      );
    }
    return user;
  }
}
