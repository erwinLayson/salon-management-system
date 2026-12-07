import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/environment.js';
import type { ApiErrorResponse, ValidationIssue } from '../types/api.types.js';
import { AppError } from '../utils/app-error.js';

interface MysqlDriverError {
  code?: string;
}

function isMysqlDriverError(error: unknown): error is MysqlDriverError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as MysqlDriverError).code === 'string'
  );
}

/**
 * Global Express error-handling middleware returning standardized error payloads.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: ValidationIssue[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Request validation failed';
    errors = err.issues.map((issue) => {
      const path = issue.path.map(String).join('.');
      return {
        ...(path ? { field: path } : {}),
        message: issue.message,
      };
    });
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.message;
  } else if (isMysqlDriverError(err)) {
    if (err.code === 'ER_DUP_ENTRY') {
      statusCode = 409;
      message = 'A record with this unique value already exists';
    } else if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
      statusCode = 400;
      message = 'Invalid or referenced database relation';
    }
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  if (env.NODE_ENV === 'production' && statusCode >= 500) {
    message = 'Internal server error';
    errors = undefined;
  }

  const payload: ApiErrorResponse = {
    success: false,
    message,
    ...(errors !== undefined && errors.length > 0 ? { errors } : {}),
  };

  res.status(statusCode).json(payload);
};
