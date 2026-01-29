import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { LocalGuard } from "@/auth/guards/local.guard";
import { AuthService } from "@/auth/auth.service";
import type { Request, Response } from "express";
import { SignupPayloadDto } from "@/auth/dto/signup.dto";
import { UserProfileDto } from "@/auth/dto/auth-response.dto";
import { JwtRefreshGuard } from "@/auth/guards/jwt-refresh.guard";
import { JwtRefreshPayload } from "@/auth/interfaces/jwt-refresh-payload.interface";
import { User } from "@/generated/prisma/client";
import { Public } from "@/auth/decorator/public.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AuthDocs } from "@/auth/docs/auth.docs";

@ApiTags("auth")
@Controller({ path: "auth", version: "1" })
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post("login")
  @UseGuards(LocalGuard)
  @AuthDocs.login()
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { access_token, refresh_token } = await this.authService.login(
      req.user as User,
    );
    this.authService.setRefreshTokenCookie(res, refresh_token);
    return { access_token };
  }

  @Public()
  @Post("signup")
  @AuthDocs.signup()
  async signup(
    @Body() signupPayloadDto: SignupPayloadDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { name, email, password, role } = signupPayloadDto;
    const { access_token, refresh_token } = await this.authService.signup(
      name,
      email,
      password,
      role,
    );
    this.authService.setRefreshTokenCookie(res, refresh_token);
    return { access_token };
  }

  @Public()
  @Post("refresh")
  @UseGuards(JwtRefreshGuard)
  @AuthDocs.refresh()
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = req.user as JwtRefreshPayload;
    const { access_token, refresh_token } =
      await this.authService.refreshTokens(user.sub, user.refreshToken);
    this.authService.setRefreshTokenCookie(res, refresh_token);
    return { access_token };
  }

  @Post("logout")
  @ApiBearerAuth("JWT-auth")
  @AuthDocs.logout()
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const userId = (req.user as User).id;
    await this.authService.logout(userId);
    this.authService.clearRefreshTokenCookie(res);
    return { message: "Logged out successfully" };
  }

  @Get("profile")
  @ApiBearerAuth("JWT-auth")
  @AuthDocs.getProfile()
  getProfile(@Req() req: Request): UserProfileDto {
    const user = req.user as {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
    };
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };
  }
}
