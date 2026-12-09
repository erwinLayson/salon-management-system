import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/database.ts";
import { AppError } from "../helper/appError.ts";

interface MySqlLikeError extends Error {
    code?: string;
    errno?: number;
}

export function notFoundHandler(req: Request, res: Response): void {
    res.status(404).json({
        success: false,
        code: "ROUTE_NOT_FOUND",
        message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    });
}

export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            code: err.code,
            message: err.message,
            ...(err.details !== undefined ? { details: err.details } : {}),
        });
        return;
    }

    if (err instanceof ZodError) {
        res.status(400).json({
            success: false,
            code: "VALIDATION_ERROR",
            message: err.issues[0]?.message ?? "Please check your input.",
            details: err.issues,
        });
        return;
    }

    const dbErr = err as MySqlLikeError;
    if (dbErr?.code === "ER_DUP_ENTRY") {
        res.status(409).json({
            success: false,
            code: "DUPLICATE_ENTRY",
            message: "A record with that value already exists.",
        });
        return;
    }

    if (dbErr?.code === "ER_NO_REFERENCED_ROW_2") {
        res.status(400).json({
            success: false,
            code: "INVALID_REFERENCE",
            message: "Referenced item does not exist.",
        });
        return;
    }

    if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({
            success: false,
            code: "INVALID_JSON",
            message: "Invalid JSON request body.",
        });
        return;
    }

    console.error("Unhandled server error:", err);

    res.status(500).json({
        success: false,
        code: "INTERNAL_SERVER_ERROR",
        message:
            env.NODE_ENV === "production"
                ? "Something went wrong. Please try again."
                : err instanceof Error
                  ? err.message
                  : "Unexpected server error.",
    });
}
