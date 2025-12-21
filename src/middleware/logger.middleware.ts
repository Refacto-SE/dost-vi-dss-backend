import { Request, Response, NextFunction } from "express";

export function logger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const timestamp = new Date().toISOString();
    const method = req.method;
    const path = req.originalUrl || req.url;
    const statusCode = res.statusCode;
    console.log(
      `[${timestamp}] ${method} ${path} ${statusCode} - ${durationMs}ms`,
    );
  });
  next();
}
