import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LocalGuard } from "./guards/local.guard";
import type { Request } from "express";
import { JwtAuthGuard } from "./guards/jwt.guards";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}
  @Post("login")
  @UseGuards(LocalGuard)
  login(@Req() req: Request) {
    // login logic here
    return req.user;
  }

  @Get("status")
  @UseGuards(JwtAuthGuard)
  status(@Req() req: Request) {
    console.log("Inside AuthController status method");
    console.log("Authenticated user:", req.user);
  }
}
