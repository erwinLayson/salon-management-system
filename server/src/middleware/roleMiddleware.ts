import type { NextFunction, Request, Response } from "express";
import { forbidden, unauthorized } from "../helper/appError.ts";
import type { UserRole } from "../types/index.ts";

export function requireRole(...allowedRoles: UserRole[]) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            throw unauthorized();
        }
        if (!allowedRoles.includes(req.user.role)) {
            throw forbidden("Only the salon owner can access this section.");
        }
        next();
    };
}
