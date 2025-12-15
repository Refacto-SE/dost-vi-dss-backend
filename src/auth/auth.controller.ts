// import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
// import { AuthService } from "./auth.service";
// import { LocalGuard } from "./guards/local.guard";
// import type { Request } from "express";
// import { JwtAuthGuard } from "./guards/jwt.guard";

// @Controller("auth")
// export class AuthController {
//   constructor(private authService: AuthService) {}
//   @Post("login")
//   @UseGuards(LocalGuard)
//   login(@Req() req: Request) {
//     // login logic here
//     return req.user;
//   }

//   @Get("status")
//   @UseGuards(JwtAuthGuard)
//   status(@Req() req: Request) {
//     console.log("Inside AuthController status method");
//     console.log("Authenticated user:", req.user);
//   }
// }

import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "./guards/jwt.guard";
import { LocalGuard } from "./guards/local.guard";
import { AuthService } from "./auth.service";
import type { Request } from "express";
import { User } from "../users/types/user.type";
import { SignupPayloadDto } from "./dto/signup.dto";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post("login")
  @UseGuards(LocalGuard)
  login(@Req() req: Request) {
    return this.authService.login(req.user as User);
    return req.user;
  }

  @Post("signup")
  signup(@Body() signupPayloadDto: SignupPayloadDto) {
    const { name, email, password } = signupPayloadDto;
    return this.authService.signup(name, email, password);
  }

  @UseGuards(JwtAuthGuard)
  @Get("profile")
  getProfile(@Req() req: Request) {
    return req.user;
  }
}
