import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";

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
      ApiResponse({
        status: 200,
        description: "Users retrieved successfully",
        schema: {
          example: [
            {
              id: "660e8400-e29b-41d4-a716-446655440001",
              name: "Admin User",
              email: "test.admin@mail.com",
              role: "ADMIN",
              status: "ACTIVE",
              created_at: "2026-01-15T10:30:00.000Z",
            },
            {
              id: "660e8400-e29b-41d4-a716-446655440002",
              name: "Evaluator User",
              email: "ded@gmail.com",
              role: "EVALUATOR",
              status: "ACTIVE",
              created_at: "2026-01-16T08:15:00.000Z",
            },
          ],
        },
      }),
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse("requires ADMIN role"),
    );
  }
}
