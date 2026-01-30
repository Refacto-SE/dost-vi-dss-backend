import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { Reflector } from "@nestjs/core";
import { Request, Response } from "express";
import {
  ApiResponse,
  PaginationMeta,
} from "../interfaces/api-response.interface";
import { RESPONSE_MESSAGE_METADATA } from "../decorators/response-message.decorator";

/**
 * Global interceptor that transforms all successful responses
 * into a standardized API response format
 */
@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<unknown>
> {
  constructor(private reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<unknown>> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { correlationId?: string }>();
    const response = context.switchToHttp().getResponse<Response>();

    // Extract correlation ID from request
    const correlationId = request.correlationId ?? "unknown";

    // Get custom message from decorator or use default
    const customMessage = this.reflector.get<string>(
      RESPONSE_MESSAGE_METADATA,
      context.getHandler(),
    );

    return next.handle().pipe(
      map((data: unknown) => {
        const statusCode = response.statusCode;
        const path = request.url;
        const timestamp = new Date().toISOString();

        // Determine if response is paginated (has meta field)
        const isPaginated = data && typeof data === "object" && "meta" in data;

        if (isPaginated) {
          // Paginated response
          const paginatedData = data as {
            data: T[];
            meta: Record<string, unknown>;
          };
          const { data: items, meta } = paginatedData;
          return {
            success: true,
            statusCode,
            message:
              customMessage ?? this.getDefaultMessage(request.method, true),
            timestamp,
            path,
            correlationId,
            data: items,
            meta: this.transformPaginationMeta(meta),
          };
        }

        // Single item response
        return {
          success: true,
          statusCode,
          message:
            customMessage ?? this.getDefaultMessage(request.method, false),
          timestamp,
          path,
          correlationId,
          data: data as T,
        };
      }),
    );
  }

  /**
   * Generate industry-standard default messages based on HTTP method
   */
  private getDefaultMessage(method: string, isPaginated: boolean): string {
    const methodUpper = method.toUpperCase();

    if (isPaginated) {
      return "Resource list retrieved successfully";
    }

    switch (methodUpper) {
      case "GET":
        return "Resource retrieved successfully";
      case "POST":
        return "Resource created successfully";
      case "PUT":
      case "PATCH":
        return "Resource updated successfully";
      case "DELETE":
        return "Resource deleted successfully";
      default:
        return "Operation completed successfully";
    }
  }

  /**
   * Transform legacy pagination format to new meta format
   */
  private transformPaginationMeta(
    meta: Record<string, unknown>,
  ): PaginationMeta {
    const page = typeof meta.page === "number" ? meta.page : 1;
    const limit = typeof meta.limit === "number" ? meta.limit : 10;
    const totalCount =
      typeof meta.total === "number"
        ? meta.total
        : typeof meta.totalCount === "number"
          ? meta.totalCount
          : 0;
    const pageCount =
      typeof meta.total_pages === "number"
        ? meta.total_pages
        : typeof meta.pageCount === "number"
          ? meta.pageCount
          : Math.ceil(totalCount / limit);
    const itemCount =
      typeof meta.itemCount === "number" ? meta.itemCount : limit;

    return {
      page,
      limit,
      itemCount,
      pageCount,
      totalCount,
      hasPreviousPage: page > 1,
      hasNextPage: page < pageCount,
    };
  }
}
