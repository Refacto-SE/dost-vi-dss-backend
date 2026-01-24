import { Request, Response, NextFunction } from "express";
import { Logger } from "@nestjs/common";

const httpLogger = new Logger("HTTP");

type RequestWithCorrelationId = Request & { correlationId: string };

export function logger(req: Request, res: Response, next: NextFunction) {
  const { method, originalUrl, ip, headers } = req;
  const userAgent = headers["user-agent"] || "";
  const start = Date.now();

  // Generate correlation ID for request tracing
  const correlationId =
    (headers["x-correlation-id"] as string) ||
    `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Attach correlation ID to request for use in other parts of app
  (req as RequestWithCorrelationId).correlationId = correlationId;

  // Log incoming request
  httpLogger.log(
    `→ ${method} ${originalUrl} | IP: ${ip} | User-Agent: ${userAgent.substring(0, 50)} | Correlation-ID: ${correlationId}`,
  );

  // Log response when finished
  res.on("finish", () => {
    const { statusCode } = res;
    const duration = Date.now() - start;
    const message = `← ${method} ${originalUrl} ${statusCode} | ${duration}ms | Correlation-ID: ${correlationId}`;

    // Use appropriate log level based on status code
    if (statusCode >= 500) {
      httpLogger.error(message);
    } else if (statusCode >= 400) {
      httpLogger.warn(message);
    } else {
      httpLogger.log(message);
    }
  });

  next();
}
