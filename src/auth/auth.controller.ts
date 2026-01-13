import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "./guards/jwt.guard";
import { LocalGuard } from "./guards/local.guard";
import { AuthService } from "./auth.service";
import type { Request } from "express";
import { SignupPayloadDto } from "./dto/signup.dto";
import { JwtRefreshGuard } from "./guards/jwt-refresh.guard";
import { JwtRefreshPayload } from "./interfaces/jwt-refresh-payload.interface";
import { User } from "src/generated/prisma/client";
import { JwtRefreshGuard } from "./guards/jwt-refresh.guard";
import { JwtRefreshPayload } from "./interfaces/jwt-refresh-payload.interface";
import { User } from "src/generated/prisma/client";
import { Public } from "./decorator/public.decorator";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post("login")
  @UseGuards(LocalGuard)
  login(@Req() req: Request) {
    return this.authService.login(req.user as User);
  }
  @Public()
  @Post("signup")
  signup(@Body() signupPayloadDto: SignupPayloadDto) {
    const { name, email, password } = signupPayloadDto;
    return this.authService.signup(name, email, password);
  }

  @Post("refresh")
  @UseGuards(JwtRefreshGuard)
  refresh(@Req() req: Request) {
    const user = req.user as JwtRefreshPayload;
    const userId = user.sub;
    const refreshToken = user.refreshToken;

    return this.authService.refreshTokens(userId, refreshToken);
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  logout(@Req() req: Request) {
    const userId = (req.user as User).id;
    return this.authService.logout(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("profile")
  getProfile(@Req() req: Request) {
    return req.user;
  }
}
