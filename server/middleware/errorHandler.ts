import type { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { sanitizeNoSqlInput } from '../utils/rentalMath';

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeNoSqlInput(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeNoSqlInput(req.query);
    for (const key of Object.keys(req.query)) {
      if (!(key in cleanQuery)) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  next();
}

export function handleValidationErrors(req: Request, res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    res.status(400).json({
      error: first.msg || 'Validation failed',
      details: errors.array().map((e) => ({ field: 'path' in e ? e.path : '', message: e.msg })),
    });
    return;
  }
  next();
}

export function globalErrorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const anyErr = err as { code?: number; message?: string; status?: number };
  if (anyErr?.code === 11000) {
    res.status(409).json({ error: 'A record with that unique value already exists.' });
    return;
  }

  const status = anyErr?.status || 500;
  const message =
    status < 500 && anyErr?.message
      ? anyErr.message
      : 'An unexpected server error occurred. Please try again.';

  console.error('[ServerError]', err);
  res.status(status).json({ error: message });
}
