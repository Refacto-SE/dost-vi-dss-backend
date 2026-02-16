import { applyDecorators, Type } from "@nestjs/common";
import {
  ApiResponse,
  ApiExtraModels,
  getSchemaPath,
  ApiProperty,
} from "@nestjs/swagger";

/**
 * Swagger decorator for standard single-item success responses
 */
export const ApiStandardResponse = <TModel extends Type<any>>(
  model: TModel,
  statusCode: number = 200,
  description: string = "Successful response",
) => {
  return applyDecorators(
    ApiExtraModels(StandardApiResponse, model),
    ApiResponse({
      status: statusCode,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(StandardApiResponse) },
          {
            properties: {
              data: {
                $ref: getSchemaPath(model),
              },
            },
          },
        ],
      },
    }),
  );
};

/**
 * Swagger decorator for paginated list responses
 */
export const ApiPaginatedResponse = <TModel extends Type<any>>(
  model: TModel,
  description: string = "Paginated list retrieved successfully",
) => {
  return applyDecorators(
    ApiExtraModels(PaginatedApiResponse, PaginationMetaResponse, model),
    ApiResponse({
      status: 200,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(PaginatedApiResponse) },
          {
            properties: {
              data: {
                type: "array",
                items: { $ref: getSchemaPath(model) },
              },
              meta: {
                $ref: getSchemaPath(PaginationMetaResponse),
              },
            },
          },
        ],
      },
    }),
  );
};

/**
 * Swagger decorator for error responses
 */
export const ApiErrorResponse = (
  statusCode: number,
  description: string,
  example?: Record<string, string[]>,
) => {
  return ApiResponse({
    status: statusCode,
    description,
    schema: {
      type: "object",
      properties: {
        success: {
          type: "boolean",
          example: false,
        },
        statusCode: {
          type: "number",
          example: statusCode,
        },
        message: {
          type: "string",
          example: description,
        },
        timestamp: {
          type: "string",
          format: "date-time",
          example: "2026-01-29T10:00:00.000Z",
        },
        path: {
          type: "string",
          example: "/api/v1/resource",
        },
        correlationId: {
          type: "string",
          format: "uuid",
          example: "550e8400-e29b-41d4-a716-446655440000",
        },
        errors: {
          type: "object",
          example: example ?? {
            field: ["validation error message"],
          },
        },
      },
    },
  });
};

// Swagger models for response documentation
class StandardApiResponse {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 200 })
  statusCode!: number;

  @ApiProperty({ example: "Resource retrieved successfully" })
  message!: string;

  @ApiProperty({ example: "2026-01-29T10:00:00.000Z" })
  timestamp!: string;

  @ApiProperty({ example: "/api/v1/resource" })
  path!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  correlationId!: string;

  @ApiProperty({ description: "Response data" })
  data!: unknown;
}

class PaginationMetaResponse {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 10 })
  itemCount!: number;

  @ApiProperty({ example: 5 })
  pageCount!: number;

  @ApiProperty({ example: 50 })
  totalCount!: number;

  @ApiProperty({ example: false })
  hasPreviousPage!: boolean;

  @ApiProperty({ example: true })
  hasNextPage!: boolean;
}

class PaginatedApiResponse {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 200 })
  statusCode!: number;

  @ApiProperty({ example: "Resource list retrieved successfully" })
  message!: string;

  @ApiProperty({ example: "2026-01-29T10:00:00.000Z" })
  timestamp!: string;

  @ApiProperty({ example: "/api/v1/resource" })
  path!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  correlationId!: string;

  @ApiProperty({ type: [Object], description: "Array of response items" })
  data!: unknown[];

  @ApiProperty({ type: PaginationMetaResponse })
  meta!: PaginationMetaResponse;
}
