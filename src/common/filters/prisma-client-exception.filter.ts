import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { Request, Response } from "express";
import { ApiResponse } from "../interfaces/api-response.interface";

/**
 * Prisma error code to HTTP status and message mapping
 *
 * Reference: https://www.prisma.io/docs/orm/reference/error-reference
 */
interface PrismaErrorMapping {
  status: HttpStatus;
  message: string;
}

const PRISMA_ERROR_MAPPINGS: Record<string, PrismaErrorMapping> = {
  // Common Query Errors
  P2000: {
    status: HttpStatus.BAD_REQUEST,
    message: "Value too long for the column",
  },
  P2001: {
    status: HttpStatus.NOT_FOUND,
    message: "Record not found",
  },
  P2002: {
    status: HttpStatus.CONFLICT,
    message: "Unique constraint violation",
  },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    message: "Foreign key constraint failed",
  },
  P2004: {
    status: HttpStatus.BAD_REQUEST,
    message: "Constraint failed on the database",
  },
  P2005: {
    status: HttpStatus.BAD_REQUEST,
    message: "Invalid value for field type",
  },
  P2006: {
    status: HttpStatus.BAD_REQUEST,
    message: "Invalid value provided",
  },
  P2007: {
    status: HttpStatus.BAD_REQUEST,
    message: "Data validation error",
  },
  P2008: {
    status: HttpStatus.BAD_REQUEST,
    message: "Failed to parse query",
  },
  P2009: {
    status: HttpStatus.BAD_REQUEST,
    message: "Failed to validate query",
  },
  P2010: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "Raw query failed",
  },
  P2011: {
    status: HttpStatus.BAD_REQUEST,
    message: "Null constraint violation",
  },
  P2012: {
    status: HttpStatus.BAD_REQUEST,
    message: "Missing required value",
  },
  P2013: {
    status: HttpStatus.BAD_REQUEST,
    message: "Missing required argument",
  },
  P2014: {
    status: HttpStatus.BAD_REQUEST,
    message: "Required relation violation",
  },
  P2015: {
    status: HttpStatus.NOT_FOUND,
    message: "Related record not found",
  },
  P2016: {
    status: HttpStatus.BAD_REQUEST,
    message: "Query interpretation error",
  },
  P2017: {
    status: HttpStatus.BAD_REQUEST,
    message: "Records not connected",
  },
  P2018: {
    status: HttpStatus.NOT_FOUND,
    message: "Required connected records not found",
  },
  P2019: {
    status: HttpStatus.BAD_REQUEST,
    message: "Input error",
  },
  P2020: {
    status: HttpStatus.BAD_REQUEST,
    message: "Value out of range",
  },
  P2021: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "Table does not exist",
  },
  P2022: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "Column does not exist",
  },
  P2023: {
    status: HttpStatus.BAD_REQUEST,
    message: "Inconsistent column data",
  },
  P2024: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message: "Connection pool timeout",
  },
  P2025: {
    status: HttpStatus.NOT_FOUND,
    message: "Record not found",
  },
  P2026: {
    status: HttpStatus.BAD_REQUEST,
    message: "Feature not supported by database",
  },
  P2027: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "Multiple database errors",
  },
  P2028: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "Transaction API error",
  },
  P2030: {
    status: HttpStatus.BAD_REQUEST,
    message: "Fulltext index not found",
  },
  P2031: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: "MongoDB replica set required",
  },
  P2033: {
    status: HttpStatus.BAD_REQUEST,
    message: "Number too large",
  },
  P2034: {
    status: HttpStatus.CONFLICT,
    message: "Transaction conflict, please retry",
  },
};

/**
 * Global exception filter for Prisma client errors
 *
 * Catches PrismaClientKnownRequestError and transforms them into
 * standardized API error responses with appropriate HTTP status codes.
 */
@Catch(PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaClientExceptionFilter.name);

  catch(exception: PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { correlationId?: string }>();

    const correlationId = request.correlationId ?? "unknown";
    const errorCode = exception.code;

    // Get error mapping or default to internal server error
    const errorMapping = PRISMA_ERROR_MAPPINGS[errorCode] ?? {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Database error",
    };

    // Build detailed error message based on error code and metadata
    const detailedMessage = this.buildDetailedMessage(
      exception,
      errorMapping.message,
    );

    // Build standardized error response
    const errorResponseBody: ApiResponse = {
      success: false,
      statusCode: errorMapping.status,
      message: detailedMessage,
      timestamp: new Date().toISOString(),
      path: request.url,
      correlationId,
      errors: {
        code: [errorCode],
        ...(this.extractFieldErrors(exception) && {
          fields: this.extractFieldErrors(exception),
        }),
      },
    };

    // Log error for monitoring
    this.logger.error(
      `[${correlationId}] Prisma Error ${errorCode}: ${request.method} ${request.url} - ${errorMapping.status} - ${detailedMessage}`,
      exception.stack,
    );

    response.status(errorMapping.status).json(errorResponseBody);
  }

  /**
   * Build a detailed error message based on error code and metadata
   */
  private buildDetailedMessage(
    exception: PrismaClientKnownRequestError,
    defaultMessage: string,
  ): string {
    const { code, meta } = exception;

    switch (code) {
      case "P2002": {
        // Unique constraint violation
        const target = meta?.target;
        if (Array.isArray(target) && target.length > 0) {
          const fields = target.join(", ");
          return `A record with this ${fields} already exists`;
        }
        if (typeof target === "string") {
          return `A record with this ${target} already exists`;
        }
        return "A record with these values already exists";
      }

      case "P2003": {
        // Foreign key constraint failed
        const fieldName = meta?.field_name;
        if (typeof fieldName === "string") {
          return `Invalid reference: ${fieldName}`;
        }
        return "Foreign key constraint failed";
      }

      case "P2025": {
        // Record not found
        const cause = meta?.cause;
        if (typeof cause === "string") {
          return cause;
        }
        const modelName = meta?.modelName;
        if (typeof modelName === "string") {
          return `${modelName} not found`;
        }
        return "Record not found";
      }

      case "P2011": {
        // Null constraint violation
        const constraint = meta?.constraint;
        if (typeof constraint === "string") {
          return `Field '${constraint}' cannot be null`;
        }
        return "Required field cannot be null";
      }

      case "P2014": {
        // Required relation violation
        const relationName = meta?.relation_name;
        const modelAName = meta?.model_a_name;
        const modelBName = meta?.model_b_name;
        if (
          typeof relationName === "string" &&
          typeof modelAName === "string" &&
          typeof modelBName === "string"
        ) {
          return `The change would violate the required relation '${relationName}' between ${modelAName} and ${modelBName}`;
        }
        return "Required relation violation";
      }

      case "P2024": {
        // Connection pool timeout
        return "Database connection timeout. Please try again";
      }

      case "P2034": {
        // Transaction conflict
        return "A concurrent update occurred. Please retry your request";
      }

      default:
        return defaultMessage;
    }
  }

  /**
   * Extract field names from error metadata for structured error response
   */
  private extractFieldErrors(
    exception: PrismaClientKnownRequestError,
  ): string[] | undefined {
    const { meta } = exception;

    if (!meta) return undefined;

    // P2002: Unique constraint - target contains field names
    if (Array.isArray(meta.target)) {
      return meta.target as string[];
    }

    // P2003: Foreign key - field_name contains the field
    if (typeof meta.field_name === "string") {
      return [meta.field_name];
    }

    // P2011: Null constraint - constraint contains field name
    if (typeof meta.constraint === "string") {
      return [meta.constraint];
    }

    return undefined;
  }
}
