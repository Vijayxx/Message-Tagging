import type { NextFunction, Request, Response } from "express";
import { AppError, isAppError } from "../lib/errors";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (isAppError(err)) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  if (err instanceof SyntaxError) {
    res.status(400).json({ error: "Invalid JSON payload", code: "INVALID_JSON" });
    return;
  }

  if (req.log) {
    req.log.error({ err }, "Unhandled error");
  }

  res.status(500).json({ error: "Internal Server Error", code: "INTERNAL_ERROR" });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "Not found", code: "NOT_FOUND" });
}

export function assert(condition: boolean, message: string, code = "BAD_REQUEST", status = 400): void {
  if (!condition) {
    throw new AppError(message, code, status);
  }
}
