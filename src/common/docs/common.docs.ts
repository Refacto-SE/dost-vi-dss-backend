import { applyDecorators, Type } from "@nestjs/common";
import {
  ApiQuery,
  ApiResponse,
  getSchemaPath,
  ApiExtraModels,
} from "@nestjs/swagger";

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
  static notFoundResponse(resource: string, path: string) {
    return ApiResponse({
      status: 404,
      description: `${resource} not found`,
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 404 },
          message: { type: "string", example: `${resource} not found` },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
        example: {
          success: false,
          statusCode: 404,
          message: `${resource} not found`,
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
        },
      },
    });
  }

  /**
   * Standard 401 Unauthorized response for missing/invalid JWT token
   */
  static unauthorizedResponse(path: string = "/api/v1/resource") {
    return ApiResponse({
      status: 401,
      description: "Unauthorized - missing or invalid JWT token",
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 401 },
          message: { type: "string", example: "Unauthorized" },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
        example: {
          success: false,
          statusCode: 401,
          message: "Unauthorized",
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
        },
      },
    });
  }

  /**
   * Standard 403 Forbidden response for insufficient permissions
   */
  static forbiddenResponse(
    requirement?: string,
    path: string = "/api/v1/resource",
  ) {
    const message = requirement
      ? `Forbidden - ${requirement}`
      : "Forbidden resource";
    return ApiResponse({
      status: 403,
      description: requirement
        ? `Forbidden - ${requirement}`
        : "Forbidden - insufficient permissions",
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 403 },
          message: { type: "string", example: message },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
        example: {
          success: false,
          statusCode: 403,
          message,
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
        },
      },
    });
  }

  /**
   * Standard 400 Bad Request response for validation errors
   */
  static badRequestResponse(
    reason?: string,
    path: string = "/api/v1/resource",
    errors?: Record<string, string[]>,
  ) {
    const message = reason || "Validation failed";
    return ApiResponse({
      status: 400,
      description: reason
        ? `Bad Request - ${reason}`
        : "Bad Request - validation failed",
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 400 },
          message: { type: "string", example: message },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
          ...(errors && {
            errors: {
              type: "object",
              example: errors,
            },
          }),
        },
        example: {
          success: false,
          statusCode: 400,
          message,
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
          ...(errors && { errors }),
        },
      },
    });
  }

  /**
   * Standard 409 Conflict response for duplicate resources
   */
  static conflictResponse(reason?: string, path: string = "/api/v1/resource") {
    const message = reason || "Resource already exists";
    return ApiResponse({
      status: 409,
      description: reason
        ? `Conflict - ${reason}`
        : "Conflict - resource already exists",
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: 409 },
          message: { type: "string", example: message },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
        },
        example: {
          success: false,
          statusCode: 409,
          message,
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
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

  /**
   * Wrap a DTO in standardized API response format
   * Use this for single-item success responses
   *
   * @param dto - The DTO class to wrap in data field
   * @param statusCode - HTTP status code (default: 200)
   * @param message - Success message
   * @param path - API endpoint path (e.g., '/api/v1/auth/login')
   * @param description - Swagger description
   * @param example - Optional example data object
   */
  static standardResponse<TModel extends Type<any>>(
    dto: TModel,
    statusCode: number = 200,
    message: string,
    path: string,
    description?: string,
    example?: unknown,
  ) {
    return applyDecorators(
      ApiExtraModels(dto),
      ApiResponse({
        status: statusCode,
        description: description || message,
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: statusCode },
            message: { type: "string", example: message },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-01-30T10:00:00.000Z",
            },
            path: { type: "string", example: path },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              $ref: getSchemaPath(dto),
            },
          },
          ...(example
            ? ({
                example: {
                  success: true,
                  statusCode,
                  message,
                  timestamp: "2026-01-30T10:00:00.000Z",
                  path,
                  correlationId: "550e8400-e29b-41d4-a716-446655440000",
                  data: example,
                },
              } as const)
            : {}),
        },
      }),
    );
  }

  /**
   * Wrap a DTO array in standardized paginated API response format
   * Use this for list/paginated responses
   *
   * @param dto - The DTO class for array items
   * @param message - Success message
   * @param path - API endpoint path (e.g., '/api/v1/projects')
   * @param description - Swagger description
   * @param example - Optional example data array
   */
  static paginatedResponse<TModel extends Type<any>>(
    dto: TModel,
    message: string = "Resource list retrieved successfully",
    path: string,
    description?: string,
    example?: unknown[],
  ) {
    return applyDecorators(
      ApiExtraModels(dto),
      ApiResponse({
        status: 200,
        description: description || message,
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: message },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-01-30T10:00:00.000Z",
            },
            path: { type: "string", example: path },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              type: "array",
              items: { $ref: getSchemaPath(dto) },
            },
            meta: {
              type: "object",
              properties: {
                page: { type: "number", example: 1 },
                limit: { type: "number", example: 10 },
                itemCount: { type: "number", example: 10 },
                pageCount: { type: "number", example: 5 },
                totalCount: { type: "number", example: 50 },
                hasPreviousPage: { type: "boolean", example: false },
                hasNextPage: { type: "boolean", example: true },
              },
            },
          },
          ...(example
            ? ({
                example: {
                  success: true,
                  statusCode: 200,
                  message,
                  timestamp: "2026-01-30T10:00:00.000Z",
                  path,
                  correlationId: "550e8400-e29b-41d4-a716-446655440000",
                  data: example,
                  meta: {
                    page: 1,
                    limit: 10,
                    itemCount: example.length,
                    pageCount: 5,
                    totalCount: 50,
                    hasPreviousPage: false,
                    hasNextPage: true,
                  },
                },
              } as const)
            : {}),
        },
      }),
    );
  }

  /**
   * Standard error response in new format
   *
   * @param statusCode - HTTP error status code
   * @param message - Error message
   * @param path - API endpoint path (e.g., '/api/v1/auth/login')
   * @param description - Swagger description
   * @param errors - Optional validation errors object
   */
  static errorResponse(
    statusCode: number,
    message: string,
    path: string,
    description?: string,
    errors?: Record<string, string[]>,
  ) {
    return ApiResponse({
      status: statusCode,
      description: description || message,
      schema: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          statusCode: { type: "number", example: statusCode },
          message: { type: "string", example: message },
          timestamp: {
            type: "string",
            format: "date-time",
            example: "2026-01-30T10:00:00.000Z",
          },
          path: { type: "string", example: path },
          correlationId: {
            type: "string",
            format: "uuid",
            example: "550e8400-e29b-41d4-a716-446655440000",
          },
          ...(errors && {
            errors: {
              type: "object",
              example: errors,
            },
          }),
        },
        example: {
          success: false,
          statusCode,
          message,
          timestamp: "2026-01-30T10:00:00.000Z",
          path,
          correlationId: "550e8400-e29b-41d4-a716-446655440000",
          ...(errors && { errors }),
        },
      },
    });
  }
}
