import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiBody } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { AuthPayloadDto } from "@/auth/dto/auth.dto";
import { SignupPayloadDto } from "@/auth/dto/signup.dto";
import { AuthResponseDto, UserProfileDto } from "@/auth/dto/auth-response.dto";

/**
 * Swagger documentation for Auth endpoints
 */
export class AuthDocs {
  /**
   * Documentation for POST /auth/login
   * User login endpoint
   */
  static login() {
    return applyDecorators(
      ApiOperation({
        summary: "User login",
        description:
          "Authenticate user with email and password. Returns JWT access token (15 min expiry) and refresh token (7 day expiry). Fetch profile separately via /auth/profile. Use test credentials: test.admin@mail.com / admin123",
      }),
      ApiBody({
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
      }),
      ApiResponse({
        status: 201,
        description:
          "Login successful. Returns access token in body, refresh token in HttpOnly cookie.",
        schema: {
          example: {
            access_token:
              "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
          },
        },
      }),
      ApiResponse({
        status: 401,
        description: "Invalid credentials - email or password is incorrect",
        schema: {
          example: {
            statusCode: 401,
            message: "Invalid credentials",
            error: "Unauthorized",
          },
        },
      }),
    );
  }

  /**
   * Documentation for POST /auth/signup
   * User registration endpoint
   */
  static signup() {
    return applyDecorators(
      ApiOperation({
        summary: "User registration",
        description:
          "Register a new user account. Password must be at least 8 characters. Role must be specified as either ADMIN or EVALUATOR.",
      }),
      ApiBody({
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
      }),
      ApiResponse({
        status: 201,
        description:
          "User successfully registered. Returns access token in body, refresh token in HttpOnly cookie. Fetch profile via /auth/profile.",
        type: AuthResponseDto,
      }),
      CommonDocs.conflictResponse("Email already exists in the system"),
      CommonDocs.badRequestResponse("Invalid input - validation failed"),
    );
  }

  /**
   * Documentation for POST /auth/refresh
   * Refresh access token endpoint
   */
  static refresh() {
    return applyDecorators(
      ApiOperation({
        summary: "Refresh access token",
        description:
          "Use refresh token from HttpOnly cookie to obtain a new access token. A new refresh token will also be set in the cookie.",
      }),
      ApiResponse({
        status: 200,
        description:
          "New tokens generated successfully. Access token in body, refresh token in HttpOnly cookie.",
        type: AuthResponseDto,
      }),
      ApiResponse({
        status: 401,
        description: "Invalid or expired refresh token",
        schema: {
          example: {
            statusCode: 401,
            message: "Invalid refresh token",
            error: "Unauthorized",
          },
        },
      }),
    );
  }

  /**
   * Documentation for POST /auth/logout
   * User logout endpoint
   */
  static logout() {
    return applyDecorators(
      ApiOperation({
        summary: "User logout",
        description:
          "Invalidate user's refresh token and clear HttpOnly cookie. Access token will remain valid until expiry but cannot be refreshed.",
      }),
      ApiResponse({
        status: 200,
        description:
          "Logout successful - refresh token invalidated and cookie cleared.",
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /auth/profile
   * Get user profile endpoint
   */
  static getProfile() {
    return applyDecorators(
      ApiOperation({
        summary: "Get user profile",
        description:
          "Get current authenticated user's profile information including name, email, role and status",
      }),
      ApiResponse({
        status: 200,
        description: "User profile retrieved successfully",
        type: UserProfileDto,
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }
}
