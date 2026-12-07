import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/environment.js';
import type { AuthenticatedUser } from '../types/auth.types.js';
import { AppError } from '../utils/app-error.js';

const tokenPayloadSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().email(),
  role: z.enum(['owner', 'receptionist', 'stylist']),
  employeeId: z.number().int().positive().optional(),
});

function extractToken(req: Parameters<RequestHandler>[0]): string | null {
  const cookieToken: unknown = req.cookies?.[env.COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    return bearerToken.length > 0 ? bearerToken : null;
  }

  return null;
}

/**
 * Verifies the JWT access token from HttpOnly cookie or Authorization header.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    next(AppError.unauthorized('Authentication token is missing'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const parsed = tokenPayloadSchema.safeParse(decoded);
    if (!parsed.success) {
      next(AppError.unauthorized('Invalid authentication token payload'));
      return;
    }

    const user: AuthenticatedUser = {
      id: parsed.data.id,
      email: parsed.data.email,
      role: parsed.data.role,
      ...(parsed.data.employeeId !== undefined ? { employeeId: parsed.data.employeeId } : {}),
    };

    req.user = user;
    next();
  } catch {
    next(AppError.unauthorized('Invalid or expired authentication token'));
  }
};
