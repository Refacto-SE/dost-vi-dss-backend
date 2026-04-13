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
          "Authenticate user with email and password. Returns a JWT access token (15 min expiry). A refresh token cookie (7 day expiry) is only set when password_change_required is false; otherwise no refresh token is issued and the refresh cookie is cleared. Fetch profile separately via /auth/profile. Use test credentials: test.admin@mail.com / admin123",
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
      CommonDocs.standardResponse(
        AuthResponseDto,
        200,
        "User authenticated successfully",
        "/api/v1/auth/login",
        "Login successful. Returns access token in body. Refresh token is set in an HttpOnly cookie only when password_change_required is false; when true, refresh token is not provided and any existing refresh cookie is cleared. User must call change-password before accessing other endpoints.",
        {
          access_token:
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.abcdef123456",
          password_change_required: false,
        },
      ),
      CommonDocs.errorResponse(
        401,
        "Invalid credentials",
        "/api/v1/auth/login",
        "Invalid credentials - email or password is incorrect",
      ),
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
      CommonDocs.standardResponse(
        AuthResponseDto,
        201,
        "User registered successfully",
        "/api/v1/auth/signup",
        "User successfully registered. Returns access token and password_change_required in body, refresh token in HttpOnly cookie.",
        {
          access_token:
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6Im1hcmlhLnNhbnRvc0Bkb3N0Lmdvdi5waCIsImlhdCI6MTcwNjAwMDAwMCwiZXhwIjoxNzA2MDAwOTAwfQ.abcdef123456",
          password_change_required: false,
        },
      ),
      CommonDocs.conflictResponse(
        "Email already exists in the system",
        "/api/v1/auth/signup",
      ),
      CommonDocs.badRequestResponse(
        "Invalid input - validation failed",
        "/api/v1/auth/signup",
      ),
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
      CommonDocs.standardResponse(
        AuthResponseDto,
        200,
        "Access token refreshed successfully",
        "/api/v1/auth/refresh",
        "New tokens generated successfully. Returns access token and password_change_required in body, refresh token in HttpOnly cookie.",
        {
          access_token:
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NjBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJlbWFpbCI6InRlc3QuYWRtaW5AbWFpbC5jb20iLCJpYXQiOjE3MDYwMDAwMDAsImV4cCI6MTcwNjAwMDkwMH0.newtoken123",
          password_change_required: false,
        },
      ),
      CommonDocs.errorResponse(
        401,
        "Invalid or expired refresh token",
        "/api/v1/auth/refresh",
      ),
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
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "User logged out successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-01-30T10:00:00.000Z",
            },
            path: { type: "string", example: "/api/v1/auth/logout" },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              type: "object",
              properties: {
                message: { type: "string", example: "Logged out successfully" },
              },
            },
          },
        },
      }),
      CommonDocs.unauthorizedResponse("/api/v1/auth/logout"),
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
      CommonDocs.standardResponse(
        UserProfileDto,
        200,
        "User profile retrieved successfully",
        "/api/v1/auth/profile",
        "User profile retrieved successfully",
        {
          id: "660e8400-e29b-41d4-a716-446655440001",
          name: "Admin User",
          email: "test.admin@mail.com",
          role: "ADMIN",
          status: "ACTIVE",
          is_first_login: true,
          sessionTimeoutMinutes: 30,
        },
      ),
      CommonDocs.unauthorizedResponse("/api/v1/auth/profile"),
    );
  }
}
