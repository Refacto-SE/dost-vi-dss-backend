import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { LocalGuard } from "@/auth/guards/local.guard";
import { AuthService } from "@/auth/auth.service";
import type { Request } from "express";
import { SignupPayloadDto } from "@/auth/dto/signup.dto";
import { AuthPayloadDto } from "@/auth/dto/auth.dto";
import { AuthResponseDto, UserProfileDto } from "@/auth/dto/auth-response.dto";
import { JwtRefreshGuard } from "@/auth/guards/jwt-refresh.guard";
import { JwtRefreshPayload } from "@/auth/interfaces/jwt-refresh-payload.interface";
import { User } from "@/generated/prisma/client";
import { Public } from "@/auth/decorator/public.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from "@nestjs/swagger";

@ApiTags("auth")
@Controller({ path: "auth", version: "1" })
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post("login")
  @UseGuards(LocalGuard)
  @ApiOperation({
    summary: "User login",
    description:
      "Authenticate user with email and password. Returns JWT access token (15 min expiry) and refresh token (7 day expiry). Fetch profile separately via /auth/profile. Use test credentials: test.admin@mail.com / admin123",
  })
  @ApiBody({
    type: AuthPayloadDto,
    examples: {
      admin: {
        summary: "Admin Login",
        value: {
          email: "test.admin@mail.com",
          password: "admin123",
        },
      },
      evaluator: {
        summary: "Evaluator Login",
        value: {
          email: "ded@gmail.com",
          password: "evaluator123",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: "Login successful. Returns access and refresh tokens.",
    schema: {
      example: {
        access_token:
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
        refresh_token:
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjYwNDgwMH0.xyz789",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Invalid credentials - email or password is incorrect",
    schema: {
      example: {
        statusCode: 401,
        message: "Invalid credentials",
        error: "Unauthorized",
      },
    },
  })
  login(@Req() req: Request) {
    return this.authService.login(req.user as User);
  }

  @Public()
  @Post("signup")
  @ApiOperation({
    summary: "User registration",
    description:
      "Register a new user account. Password must be at least 8 characters. New users are created with EVALUATOR role by default.",
  })
  @ApiBody({
    type: SignupPayloadDto,
    examples: {
      example1: {
        summary: "New Evaluator",
        value: {
          name: "Dr. Juan Dela Cruz",
          email: "juan.delacruz@dost.gov.ph",
          password: "SecureP@ss123",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description:
      "User successfully registered. Returns access and refresh tokens. Fetch profile via /auth/profile.",
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: "Email already exists in the system",
    schema: {
      example: {
        statusCode: 409,
        message: "User with this email already exists",
        error: "Conflict",
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Invalid input - validation failed",
    schema: {
      example: {
        statusCode: 400,
        message: [
          "password must be longer than or equal to 8 characters",
          "email must be an email",
        ],
        error: "Bad Request",
      },
    },
  })
  signup(@Body() signupPayloadDto: SignupPayloadDto) {
    const { name, email, password } = signupPayloadDto;
    return this.authService.signup(name, email, password);
  }

  @Public()
  @Post("refresh")
  @UseGuards(JwtRefreshGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Refresh access token",
    description:
      "Use refresh token to obtain a new access token and refresh token pair. Pass refresh token in Authorization header.",
  })
  @ApiResponse({
    status: 200,
    description: "New tokens generated successfully",
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: "Invalid or expired refresh token",
    schema: {
      example: {
        statusCode: 401,
        message: "Invalid refresh token",
        error: "Unauthorized",
      },
    },
  })
  refresh(@Req() req: Request) {
    const user = req.user as JwtRefreshPayload;
    const userId = user.sub;
    const refreshToken = user.refreshToken;

    return this.authService.refreshTokens(userId, refreshToken);
  }

  @Post("logout")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "User logout",
    description:
      "Invalidate user's refresh token. Access token will remain valid until expiry but cannot be refreshed.",
  })
  @ApiResponse({
    status: 200,
    description:
      "Logout successful - refresh token invalidated. Empty response body.",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing access token",
  })
  logout(@Req() req: Request) {
    const userId = (req.user as User).id;
    return this.authService.logout(userId);
  }

  @Get("profile")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get user profile",
    description:
      "Get current authenticated user's profile information including role and status",
  })
  @ApiResponse({
    status: 200,
    description: "User profile retrieved successfully",
    type: UserProfileDto,
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing access token",
  })
  getProfile(@Req() req: Request) {
    return req.user;
  }
}
