import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";
import { ApiResponse } from "../interfaces/api-response.interface";

/**
 * Global exception filter that transforms all errors
 * into a standardized API error response format
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { correlationId?: string }>();

    // Extract correlation ID from request
    const correlationId = request.correlationId ?? "unknown";

    // Determine status code and error details
    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const errorResponse = isHttpException
      ? exception.getResponse()
      : { message: "Internal server error" };

    // Extract error message and validation errors
    let message: string;
    let errors: Record<string, string[]> | string[] | undefined;

    if (typeof errorResponse === "object" && errorResponse !== null) {
      const errorObj = errorResponse as Record<string, unknown>;

      // Handle validation errors from class-validator
      if (Array.isArray(errorObj.message)) {
        message = "Validation failed";
        errors = this.transformValidationErrors(
          errorObj.message as Array<string | Record<string, unknown>>,
        );
      } else {
        message =
          typeof errorObj.message === "string"
            ? errorObj.message
            : "An error occurred";
        // If there are validation errors in a different format
        if (errorObj.errors && typeof errorObj.errors === "object") {
          errors = errorObj.errors as Record<string, string[]>;
        }
      }
    } else {
      message = String(errorResponse);
    }

    // Build standardized error response
    const errorResponseBody: ApiResponse = {
      success: false,
      statusCode,
      message: this.getErrorMessage(statusCode, message),
      timestamp: new Date().toISOString(),
      path: request.url,
      correlationId,
      ...(errors && { errors }),
    };

    // Log error for monitoring
    this.logger.error(
      `[${correlationId}] ${request.method} ${request.url} - ${statusCode} - ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    response.status(statusCode).json(errorResponseBody);
  }

  /**
   * Transform class-validator error messages into structured format
   */
  private transformValidationErrors(
    messages: Array<string | Record<string, unknown>>,
  ): Record<string, string[]> {
    const errors: Record<string, string[]> = {};

    messages.forEach((msg) => {
      if (typeof msg === "string") {
        // Simple string message
        if (!errors.general) {
          errors.general = [];
        }
        errors.general.push(msg);
      } else if (msg && typeof msg === "object") {
        // ValidationError object from class-validator
        const field = typeof msg.property === "string" ? msg.property : "field";
        const constraints = msg.constraints as
          | Record<string, string>
          | undefined;
        errors[field] = constraints ? Object.values(constraints) : [];
      }
    });

    return errors;
  }

  /**
   * Get industry-standard error messages for common HTTP status codes
   */
  private getErrorMessage(statusCode: number, originalMessage: string): string {
    // If we have a specific message, use it (but refine common ones)
    const commonMessages: Record<number, string> = {
      400: "Invalid request parameters",
      401: "Authentication required",
      403: "Access denied",
      404: "Resource not found",
      409: "Resource conflict",
      422: "Validation failed",
      429: "Too many requests",
      500: "Internal server error",
      502: "Bad gateway",
      503: "Service unavailable",
      504: "Gateway timeout",
    };

    // Use original message unless it's generic or we have a better one
    if (
      originalMessage === "Bad Request" ||
      originalMessage === "Unauthorized" ||
      originalMessage === "Forbidden" ||
      originalMessage === "Not Found" ||
      originalMessage === "Conflict" ||
      originalMessage === "Internal Server Error"
    ) {
      return commonMessages[statusCode] || originalMessage;
    }

    return originalMessage;
  }
}
