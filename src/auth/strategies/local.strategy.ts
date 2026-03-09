import { Strategy } from "passport-local";
import { PassportStrategy } from "@nestjs/passport";
import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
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

    if (user.status === UserStatus.DEACTIVATED) {
      if (user.refresh_token) {
        await this.authService.logout(user.id);
      }

      throw new ForbiddenException(
        "Your account has been deactivated. Please contact admin.",
      );
    }
    return user;
  }
}
