import type { RequestHandler } from 'express';
import type { UserRole } from '../types/auth.types.js';
import { AppError } from '../utils/app-error.js';

/**
 * Restricts route access to users holding one of the permitted roles.
 */
export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(AppError.forbidden('Insufficient permissions for this resource'));
      return;
    }

    next();
  };
}
