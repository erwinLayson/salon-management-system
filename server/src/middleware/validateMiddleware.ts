import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { badRequest } from "../helper/appError.ts";

export function validateBody<T>(schema: ZodType<T>) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const firstMessage = result.error.issues[0]?.message ?? "Please check your input.";
            throw badRequest(firstMessage, result.error.issues);
        }
        req.body = result.data;
        next();
    };
}

export function validateQuery<T>(schema: ZodType<T>) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.query);
        if (!result.success) {
            const firstMessage = result.error.issues[0]?.message ?? "Invalid query parameters.";
            throw badRequest(firstMessage, result.error.issues);
        }
        res.locals["query"] = result.data;
        next();
    };
}

export function validateParams<T>(schema: ZodType<T>) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.params);
        if (!result.success) {
            const firstMessage = result.error.issues[0]?.message ?? "Invalid route parameter.";
            throw badRequest(firstMessage, result.error.issues);
        }
        res.locals["params"] = result.data;
        next();
    };
}
