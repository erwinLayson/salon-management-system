import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import type { ValidationIssue } from '../types/api.types.js';
import { AppError } from '../utils/app-error.js';

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates incoming request body, query, and params against Zod schemas.
 */
export function validateRequest(schemas: ValidationSchemas): RequestHandler {
  return async (req, res, next) => {
    const issues: ValidationIssue[] = [];

    if (schemas.params) {
      const result = await schemas.params.safeParseAsync(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.map(String).join('.');
          issues.push({
            ...(path ? { field: `params.${path}` } : { field: 'params' }),
            message: issue.message,
          });
        }
      } else {
        res.locals['validatedParams'] = result.data;
      }
    }

    if (schemas.query) {
      const result = await schemas.query.safeParseAsync(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.map(String).join('.');
          issues.push({
            ...(path ? { field: `query.${path}` } : { field: 'query' }),
            message: issue.message,
          });
        }
      } else {
        res.locals['validatedQuery'] = result.data;
      }
    }

    if (schemas.body) {
      const result = await schemas.body.safeParseAsync(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.map(String).join('.');
          issues.push({
            ...(path ? { field: path } : {}),
            message: issue.message,
          });
        }
      } else {
        req.body = result.data;
      }
    }

    if (issues.length > 0) {
      next(AppError.badRequest('Request validation failed', issues));
      return;
    }

    next();
  };
}
