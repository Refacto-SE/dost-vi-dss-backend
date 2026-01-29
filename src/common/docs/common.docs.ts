import { applyDecorators } from "@nestjs/common";
import { ApiQuery, ApiResponse } from "@nestjs/swagger";

/**
 * Common Swagger documentation decorators used across multiple modules
 */
export class CommonDocs {
  /**
   * Standard pagination query parameters
   */
  static pagination() {
    return applyDecorators(
      ApiQuery({
        name: "page",
        required: false,
        type: Number,
        description: "Page number (1-based)",
        example: 1,
      }),
      ApiQuery({
        name: "limit",
        required: false,
        type: Number,
        description: "Items per page",
        example: 10,
      }),
    );
  }

  /**
   * Standard 404 Not Found response
   */
  static notFoundResponse(resource: string) {
    return ApiResponse({
      status: 404,
      description: `${resource} not found`,
      schema: {
        example: {
          statusCode: 404,
          message: `${resource} not found`,
          error: "Not Found",
        },
      },
    });
  }

  /**
   * Standard 401 Unauthorized response for missing/invalid JWT token
   */
  static unauthorizedResponse() {
    return ApiResponse({
      status: 401,
      description: "Unauthorized - missing or invalid JWT token",
      schema: {
        example: {
          statusCode: 401,
          message: "Unauthorized",
          error: "Unauthorized",
        },
      },
    });
  }

  /**
   * Standard 403 Forbidden response for insufficient permissions
   */
  static forbiddenResponse(requirement?: string) {
    return ApiResponse({
      status: 403,
      description: requirement
        ? `Forbidden - ${requirement}`
        : "Forbidden - insufficient permissions",
      schema: {
        example: {
          statusCode: 403,
          message: "Forbidden resource",
          error: "Forbidden",
        },
      },
    });
  }

  /**
   * Standard 400 Bad Request response for validation errors
   */
  static badRequestResponse(reason?: string) {
    return ApiResponse({
      status: 400,
      description: reason
        ? `Bad Request - ${reason}`
        : "Bad Request - validation failed",
      schema: {
        example: {
          statusCode: 400,
          message: ["field must be a string", "field should not be empty"],
          error: "Bad Request",
        },
      },
    });
  }

  /**
   * Standard 409 Conflict response for duplicate resources
   */
  static conflictResponse(reason?: string) {
    return ApiResponse({
      status: 409,
      description: reason
        ? `Conflict - ${reason}`
        : "Conflict - resource already exists",
      schema: {
        example: {
          statusCode: 409,
          message: "Resource already exists",
          error: "Conflict",
        },
      },
    });
  }

  /**
   * Standard 500 Internal Server Error response
   */
  static internalServerErrorResponse() {
    return ApiResponse({
      status: 500,
      description: "Internal Server Error",
      schema: {
        example: {
          statusCode: 500,
          message: "Internal server error",
          error: "Internal Server Error",
        },
      },
    });
  }

  /**
   * Combine common authentication-related responses
   */
  static authResponses() {
    return applyDecorators(
      CommonDocs.unauthorizedResponse(),
      CommonDocs.forbiddenResponse(),
    );
  }
}
