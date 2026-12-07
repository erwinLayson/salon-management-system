import type { Response } from 'express';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api.types.js';

interface SendSuccessOptions<T> {
  statusCode?: number;
  message: string;
  data: T;
  meta?: Record<string, unknown> | PaginationMeta;
}

/**
 * Sends a standardized JSON success response across all REST API endpoints.
 */
export function sendSuccess<T>(res: Response, options: SendSuccessOptions<T>): Response {
  const { statusCode = 200, message, data, meta } = options;

  const payload: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(meta !== undefined ? { meta } : {}),
  };

  return res.status(statusCode).json(payload);
}
