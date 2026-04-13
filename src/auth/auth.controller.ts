import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { LocalGuard } from "@/auth/guards/local.guard";
import { AuthService } from "@/auth/auth.service";
import type { Request, Response } from "express";
import { SignupPayloadDto } from "@/auth/dto/signup.dto";
import { UserProfileDto } from "@/auth/dto/auth-response.dto";
import { JwtRefreshGuard } from "@/auth/guards/jwt-refresh.guard";
import { JwtRefreshPayloadDto } from "@/auth/dto/jwt-payload.dto";
import { User } from "@/generated/prisma/client";
import { Public } from "@/auth/decorator/public.decorator";
import { AllowTempPasswordToken } from "@/auth/decorator/allow-temp-password-token.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AuthDocs } from "@/auth/docs/auth.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("auth")
@Controller({ path: "auth", version: "1" })
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post("login")
  @UseGuards(LocalGuard)
  @AuthDocs.login()
  @ResponseMessage("User authenticated successfully")
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { access_token, refresh_token, password_change_required } =
      await this.authService.login(req.user as User);

    if (refresh_token) {
      this.authService.setRefreshTokenCookie(res, refresh_token);
    } else {
      this.authService.clearRefreshTokenCookie(res);
    }

    return { access_token, password_change_required };
  }

  @Public()
  @Post("signup")
  @AuthDocs.signup()
  @ResponseMessage("User registered successfully")
  async signup(
    @Body() signupPayloadDto: SignupPayloadDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { name, email, password, role, office, position } = signupPayloadDto;
    const { access_token, refresh_token, password_change_required } =
      await this.authService.signup(
        name,
        email,
        password,
        role,
        office,
        position,
      );

    if (refresh_token) {
      this.authService.setRefreshTokenCookie(res, refresh_token);
    } else {
      this.authService.clearRefreshTokenCookie(res);
    }

    return { access_token, password_change_required };
  }

  @Public()
  @Post("refresh")
  @UseGuards(JwtRefreshGuard)
  @AuthDocs.refresh()
  @ResponseMessage("Access token refreshed successfully")
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = req.user as JwtRefreshPayloadDto;

    if (!user.refreshToken) {
      throw new UnauthorizedException("Access Denied");
    }

    const { access_token, refresh_token, password_change_required } =
      await this.authService.refreshTokens(
        user.sub,
        user.refreshToken,
        user.sid,
      );

    if (refresh_token) {
      this.authService.setRefreshTokenCookie(res, refresh_token);
    } else {
      this.authService.clearRefreshTokenCookie(res);
    }

    return { access_token, password_change_required };
  }

  @Post("logout")
  @ApiBearerAuth("JWT-auth")
  @AuthDocs.logout()
  @ResponseMessage("User logged out successfully")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const user = req.user as User & { sid?: string };
    await this.authService.logout(user.id, user.sid);
    this.authService.clearRefreshTokenCookie(res);
    return { message: "Logged out successfully" };
  }

  @Get("profile")
  @ApiBearerAuth("JWT-auth")
  @AllowTempPasswordToken()
  @AuthDocs.getProfile()
  @ResponseMessage("User profile retrieved successfully")
  async getProfile(@Req() req: Request): Promise<UserProfileDto> {
    const user = req.user as UserProfileDto;
    const systemConfig = await this.authService.getSessionTimeoutConfig();

    return {
      ...user,
      sessionTimeoutMinutes: systemConfig.sessionTimeoutMinutes,
    };
  }
}
