import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiBody } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { UserProfileDto } from "@/auth/dto/auth-response.dto";
import {
  ChangeProfileInfoDto,
  ChangePasswordDto,
  ChangePasswordResponseDto,
  ChangeProfileInfoResponseDto,
} from "@/users/dto";

/**
 * Swagger documentation for Users endpoints
 */
export class UsersDocs {
  /**
   * Documentation for GET /users/admin/all
   * List all users (admin only)
   */
  static getAll() {
    return applyDecorators(
      ApiOperation({
        summary: "List all users (admin only)",
        description:
          "Retrieve a list of all users in the system. Only accessible by users with ADMIN role.",
      }),
      CommonDocs.paginatedResponse(
        UserProfileDto,
        "Users list retrieved successfully",
        "/api/v1/users/admin/all",
        "Users retrieved successfully",
        [
          {
            id: "660e8400-e29b-41d4-a716-446655440001",
            name: "Admin User",
            email: "test.admin@mail.com",
            role: "ADMIN",
            status: "ACTIVE",
          },
          {
            id: "660e8400-e29b-41d4-a716-446655440002",
            name: "Evaluator User",
            email: "ded@gmail.com",
            role: "EVALUATOR",
            status: "ACTIVE",
          },
        ],
      ),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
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
          "Allows an authenticated user (ADMIN or EVALUATOR) to update their name, email, department, or position.",
      }),
      ApiBody({
        type: ChangeProfileInfoDto,
        examples: {
          example: {
            value: {
              new_name: "John Doe",
              new_email: "john.doe@email.com",
              new_department: "IT Department",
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
        ChangePasswordResponseDto,
        200,
        "Password changed successfully",
        "/api/v1/users/change-password",
        "Password updated successfully",
      ),
      CommonDocs.badRequestResponse(),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN or EVALUATOR role"),
    );
  }
}
