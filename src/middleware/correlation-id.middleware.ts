import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";

/**
 * Middleware to generate and attach correlation ID to each request
 * Enables request tracing across the application lifecycle
 */
@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const correlationId = randomUUID();

    // Attach to request object for use in interceptors/filters
    (req as Request & { correlationId: string }).correlationId = correlationId;

    // expose in response headers for client-side tracing
    res.setHeader("X-Correlation-ID", correlationId);

    next();
  }
}
