import { applyDecorators } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { UserProfileDto } from "@/auth/dto/auth-response.dto";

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
}
