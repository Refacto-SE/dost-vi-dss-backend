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
    description:
      "Login successful. Returns access token in body, refresh token in HttpOnly cookie.",
    schema: {
      example: {
        access_token:
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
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
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { access_token, refresh_token } = await this.authService.login(
      req.user as User,
    );
    this.authService.setRefreshTokenCookie(res, refresh_token);
    return { access_token };
  }

  @Public()
  @Post("signup")
  @ApiOperation({
    summary: "User registration",
    description:
      "Register a new user account. Password must be at least 8 characters. Role must be specified as either ADMIN or EVALUATOR.",
  })
  @ApiBody({
    type: SignupPayloadDto,
    examples: {
      admin: {
        summary: "New Admin",
        value: {
          name: "Dr. Maria Santos",
          email: "maria.santos@dost.gov.ph",
          password: "SecureP@ss123",
          role: "ADMIN",
        },
      },
      evaluator: {
        summary: "New Evaluator",
        value: {
          name: "Dr. Juan Dela Cruz",
          email: "juan.delacruz@dost.gov.ph",
          password: "SecureP@ss123",
          role: "EVALUATOR",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description:
      "User successfully registered. Returns access token in body, refresh token in HttpOnly cookie. Fetch profile via /auth/profile.",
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
  @ApiOperation({
    summary: "Refresh access token",
    description:
      "Use refresh token from HttpOnly cookie to obtain a new access token. A new refresh token will also be set in the cookie.",
  })
  @ApiResponse({
    status: 200,
    description:
      "New tokens generated successfully. Access token in body, refresh token in HttpOnly cookie.",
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
  @ApiOperation({
    summary: "User logout",
    description:
      "Invalidate user's refresh token and clear HttpOnly cookie. Access token will remain valid until expiry but cannot be refreshed.",
  })
  @ApiResponse({
    status: 200,
    description:
      "Logout successful - refresh token invalidated and cookie cleared.",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid or missing access token",
  })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const userId = (req.user as User).id;
    await this.authService.logout(userId);
    this.authService.clearRefreshTokenCookie(res);
    return { message: "Logged out successfully" };
  }

  @Get("profile")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Get user profile",
    description:
      "Get current authenticated user's profile information including name, email, role and status",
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
