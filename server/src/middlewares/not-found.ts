import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.js';

/**
 * Handles requests to undefined API routes with a standardized 404 error.
 */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};
