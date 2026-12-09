import type { NextFunction, Request, Response } from "express";
import { AppError } from "../helper/appError.ts";

interface Bucket {
    count: number;
    resetAt: number;
}

export function createSimpleRateLimiter(options: {
    windowMs: number;
    max: number;
    message?: string;
}) {
    const buckets = new Map<string, Bucket>();

    return (req: Request, _res: Response, next: NextFunction): void => {
        const key = req.ip || "unknown";
        const now = Date.now();
        const existing = buckets.get(key);

        if (!existing || now >= existing.resetAt) {
            buckets.set(key, { count: 1, resetAt: now + options.windowMs });
            next();
            return;
        }

        if (existing.count >= options.max) {
            next(
                new AppError(
                    429,
                    options.message ??
                        "Too many booking attempts. Please wait a few minutes.",
                    "RATE_LIMITED",
                ),
            );
            return;
        }

        existing.count += 1;
        next();
    };
}
