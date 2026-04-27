import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiBody, ApiQuery, ApiResponse } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { AuthResponseDto, UserProfileDto } from "@/auth/dto/auth-response.dto";
import {
  ChangeProfileInfoDto,
  ChangePasswordDto,
  ChangeProfileInfoResponseDto,
  CompleteTourResponseDto,
  UserProfileInfoDto,
} from "@/users/dto";
import { AllUsersDto, UsersSummaryDto } from "@/users/dto";

/**
 * Swagger documentation for Users endpoints
 */

export class UsersDocs {
  /**
   * GET /users/summary
   * Users summary
   */
  static getSummary() {
    return applyDecorators(
      ApiOperation({
        summary: "Get users summary (admin only)",
        description:
          "Retrieve total users, admins, evaluators, and total evaluations",
      }),
      CommonDocs.standardResponse(
        UsersSummaryDto,
        200,
        "Users summary retrieved successfully",
        "/api/v1/users/summary",
        "A summary of details for all users",
        {
          total_users: 10,
          total_administrators: 3,
          total_evaluators: 7,
          total_evaluations: 15,
        },
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
    );
  }

  /**
   * GET /users/all?name=&email=
   * Get all users (with optional search)
   */
  static getAllUsers() {
    return applyDecorators(
      ApiOperation({
        summary: "Get all users (ADMIN only)",
        description:
          "Retrieve a paginated list of all ADMIN and EVALUATOR users. " +
          "Supports optional filtering by name or email. " +
          "Includes evaluation_count per user.",
      }),

      ApiQuery({
        name: "page",
        required: false,
        type: Number,
        description: "Page number for pagination (default: 1)",
        example: 1,
      }),

      ApiQuery({
        name: "limit",
        required: false,
        type: Number,
        description: "Number of users per page (default: 10)",
        example: 10,
      }),

      ApiQuery({
        name: "search",
        required: false,
        type: String,
        description: "Search term to filter users by name or email",
        example: "john",
      }),

      CommonDocs.paginatedResponse(
        AllUsersDto,
        "Users retrieved successfully",
        "/api/v1/users/all",
        "Paginated list of admin and evaluator users with evaluation count",
        [
          {
            id: "660e8400-e29b-41d4-a716-446655440001",
            name: "Admin User",
            email: "admin@test.com",
            role: "ADMIN",
            status: "ACTIVE",
            created_at: "2026-03-03T09:38:04.037Z",
            office: "DOST Regional Office",
            position: "Senior Science Research Specialist",
            evaluation_count: 0,
          },
          {
            id: "660e8400-e29b-41d4-a716-446655440002",
            name: "Evaluator User",
            email: "eval@test.com",
            role: "EVALUATOR",
            status: "ACTIVE",
            created_at: "2026-04-03T09:38:04.037Z",
            office: "PSTO",
            position: "Junior Evaluator",
            evaluation_count: 5,
          },
        ],
      ),

      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("Requires ADMIN role"),
    );
  }

  static getProfileInfo() {
    return applyDecorators(
      ApiOperation({
        summary: "Get current user profile",
        description:
          "Retrieve the authenticated user's profile information including name, email, office, and position.",
      }),

      CommonDocs.standardResponse(
        UserProfileInfoDto,
        200,
        "Profile information retrieved successfully",
        "/api/v1/users/profile-info",
        "Current user's profile information",
        {
          name: "Admin User",
          email: "admin@mail.com",
          office: "DOST Regional Office",
          position: "Senior Evaluator",
          is_first_login: true,
        },
      ),
      CommonDocs.badRequestResponse(),
      CommonDocs.unauthorizedResponse(),
    );
  }
  /**
   * PATCH /users/change-profile-info
   */
  static changeProfileInfo() {
    return applyDecorators(
      ApiOperation({
        summary: "Update profile information",
        description:
          "Allows an authenticated user (ADMIN or EVALUATOR) to update their name, office, or position.",
      }),
      ApiBody({
        type: ChangeProfileInfoDto,
        examples: {
          example: {
            value: {
              new_name: "John Doe",
              new_office: "IT Office",
              new_position: "Senior Evaluator",
            },
          },
        },
      }),
      CommonDocs.standardResponse(
        ChangeProfileInfoResponseDto,
        200,
        "Profile updated successfully",
        "/api/v1/users/change-profile-info",
        "Profile updated successfully",
      ),
      CommonDocs.badRequestResponse(),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN or EVALUATOR role"),
    );
  }

  /**
   * PATCH /users/complete-tour
   */
  static completeTour() {
    return applyDecorators(
      ApiOperation({
        summary: "Mark user tour as completed",
        description:
          "Sets is_first_login to false for the authenticated user after completing or dismissing the frontend tour.",
      }),
      CommonDocs.standardResponse(
        CompleteTourResponseDto,
        200,
        "Tour completed successfully",
        "/api/v1/users/complete-tour",
        "Tour completed successfully",
        {
          message: "Tour completed successfully",
        },
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN or EVALUATOR role"),
      CommonDocs.notFoundResponse(
        "User not found",
        "/api/v1/users/complete-tour",
      ),
    );
  }

  /**
   * PATCH /users/change-password
   */
  static changePassword() {
    return applyDecorators(
      ApiOperation({
        summary: "Change user password",
        description:
          "Allows an authenticated user (ADMIN or EVALUATOR) to change their password by providing the current password.",
      }),
      ApiBody({
        type: ChangePasswordDto,
        examples: {
          example: {
            value: {
              current_password: "oldPassword123",
              new_password: "newSecurePassword123",
            },
          },
        },
      }),
      CommonDocs.standardResponse(
        AuthResponseDto,
        200,
        "Password updated successfully",
        "/api/v1/users/change-password",
        "Password updated successfully. If this password change is part of an initial forced password change, the refresh token is rotated and set as an HttpOnly cookie; for normal password changes, the refresh cookie is not modified.",
      ),
      CommonDocs.badRequestResponse(),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN or EVALUATOR role"),
    );
  }

  /**
   * POST /users/new
   * Add new user
   */
  static addNewUser() {
    return applyDecorators(
      ApiOperation({
        summary: "Add a new user (admin only)",
        description:
          "Create a new user with backend-generated temporary password and role specified by the admin",
      }),
      ApiBody({
        schema: {
          type: "object",
          properties: {
            name: { type: "string", example: "Sean Ashton" },
            email: { type: "string", example: "sean@test.com" },
            role: {
              type: "string",
              enum: ["ADMIN", "EVALUATOR"],
              example: "EVALUATOR",
            },
            office: { type: "string", example: "IT Office" },
            position: { type: "string", example: "Senior Evaluator" },
          },
          required: ["name", "email", "role", "office", "position"],
        },
      }),
      CommonDocs.standardResponse(
        UserProfileDto,
        201,
        "User created successfully",
        "/api/v1/users/new",
        "Add new user",
        {
          id: "660e8400-e29b-41d4-a716-446655440003",
          name: "Sean Ashton",
          email: "sean@test.com",
          role: "EVALUATOR",
          status: "PENDING",
          office: "IT Office",
          position: "Senior Evaluator",
        },
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
      CommonDocs.conflictResponse("Email already in use"),
    );
  }

  /**
   * PATCH /users/:userId/status
   * Update user status
   */
  static updateStatus() {
    return applyDecorators(
      ApiOperation({
        summary: "Update user status (admin only)",
        description:
          "Update the status of a user to ACTIVE, INACTIVE, or SUSPENDED",
      }),
      ApiBody({
        schema: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: ["ACTIVE", "DEACTIVATED", "PENDING", "EXPIRED"],
              example: "ACTIVE",
            },
          },
          required: ["status"],
        },
      }),
      CommonDocs.standardResponse(
        UserProfileDto,
        200,
        "User status updated successfully",
        "/api/v1/users/{userId}/status",
        "Update user status",
        {
          id: "660e8400-e29b-41d4-a716-446655440003",
          name: "Sean Ashton",
          email: "sean@test.com",
          role: "EVALUATOR",
          status: "ACTIVE",
        },
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
      CommonDocs.notFoundResponse(
        "User not found",
        "/api/v1/users/{userId}/status",
      ),
      CommonDocs.badRequestResponse("Invalid status value"),
    );
  }

  /**
   * DELETE /users/:userId/delete
   * Remove a user
   */
  static removeUser() {
    return applyDecorators(
      ApiOperation({
        summary: "Delete user (admin only)",
        description: "Deletes a user by ID. Only accessible by ADMIN",
      }),
      CommonDocs.standardResponse(
        UserProfileDto,
        200,
        "User deleted successfully",
        "/api/v1/users/{userId}/delete",
        "Remove user from the system",
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
      CommonDocs.notFoundResponse("User not found", "/{userId}/delete"),
    );
  }

  /**
   * PATCH /users/:userId/resend-temp-password
   * Resend temporary password for expired users
   */
  static resendTempPassword(): MethodDecorator {
    return applyDecorators(
      ApiOperation({
        summary: "Resend temporary password (admin only)",
        description:
          "Resends a new temporary password to an EXPIRED user, resets their status to PENDING, and starts a new password change deadline.",
      }),
      ApiResponse({
        status: 200,
        description: "Temporary password resent successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Temporary password resent successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-01-30T10:00:00.000Z",
            },
            path: {
              type: "string",
              example: "/api/v1/users/{userId}/resend-temp-password",
            },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: { type: "null", example: null },
          },
          example: {
            success: true,
            statusCode: 200,
            message: "Temporary password resent successfully",
            timestamp: "2026-01-30T10:00:00.000Z",
            path: "/api/v1/users/660e8400-e29b-41d4-a716-446655440003/resend-temp-password",
            correlationId: "550e8400-e29b-41d4-a716-446655440000",
            data: null,
          },
        },
      }),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse(
        "requires ADMIN role",
        "/api/v1/users/{userId}/resend-temp-password",
      ),
      CommonDocs.notFoundResponse(
        "User",
        "/api/v1/users/{userId}/resend-temp-password",
      ),
      CommonDocs.badRequestResponse(
        "User is not eligible for temporary password resend",
        "/api/v1/users/{userId}/resend-temp-password",
      ),
      CommonDocs.errorResponse(
        500,
        "Failed to send temporary password email. Account remains expired.",
        "/api/v1/users/{userId}/resend-temp-password",
      ),
    );
  }

  /**
   * PATCH /users/:userId/reset-password
   * Admin reset password for active/deactivated users
   */
  static adminResetPassword(): MethodDecorator {
    return applyDecorators(
      ApiOperation({
        summary: "Reset user password (admin only)",
        description:
          "Issues a new temporary password for an ACTIVE or DEACTIVATED user who has forgotten their password. " +
          "Revokes all active sessions, sets password_must_change to true, and emails the new temp password. " +
          "The user must log in with the temporary password and change it within the deadline.",
      }),
      ApiResponse({
        status: 200,
        description: "Password reset successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Password reset successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-01-30T10:00:00.000Z",
            },
            path: {
              type: "string",
              example: "/api/v1/users/{userId}/reset-password",
            },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: { type: "null", example: null },
          },
        },
      }),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse(
        "requires ADMIN role",
        "/api/v1/users/{userId}/reset-password",
      ),
      CommonDocs.notFoundResponse(
        "User",
        "/api/v1/users/{userId}/reset-password",
      ),
      CommonDocs.badRequestResponse(
        "Password reset is only available for active or deactivated users",
        "/api/v1/users/{userId}/reset-password",
      ),
      CommonDocs.errorResponse(
        500,
        "Failed to send reset password email. Password has not been changed.",
        "/api/v1/users/{userId}/reset-password",
      ),
    );
  }
}
