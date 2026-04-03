import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { IS_PUBLIC_KEY } from "@/auth/decorator/public.decorator";
import { ALLOW_TEMP_PASSWORD_TOKEN_KEY } from "@/auth/decorator/allow-temp-password-token.decorator";

type GuardUser = {
  password_must_change?: boolean;
  token_scope?: string;
};

@Injectable()
export class TempPasswordRestrictionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const allowTempPasswordToken = this.reflector.getAllAndOverride<boolean>(
      ALLOW_TEMP_PASSWORD_TOKEN_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (allowTempPasswordToken) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as GuardUser | undefined;

    if (!user) {
      return true;
    }

    const requiresPasswordChange =
      user.password_must_change === true ||
      user.token_scope === "password_change_only";

    if (requiresPasswordChange) {
      throw new ForbiddenException(
        "Password change required. Access is restricted until you update your password.",
      );
    }

    return true;
  }
}
