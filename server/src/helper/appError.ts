export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly details?: unknown;

    constructor(
        statusCode: number,
        message: string,
        code = "APP_ERROR",
        details?: unknown,
    ) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export function badRequest(message: string, details?: unknown): AppError {
    return new AppError(400, message, "BAD_REQUEST", details);
}

export function unauthorized(message = "Please sign in to continue."): AppError {
    return new AppError(401, message, "UNAUTHORIZED");
}

export function forbidden(
    message = "You do not have permission to perform this action.",
): AppError {
    return new AppError(403, message, "FORBIDDEN");
}

export function notFound(message = "Requested record was not found."): AppError {
    return new AppError(404, message, "NOT_FOUND");
}

export function conflict(
    message: string,
    code = "CONFLICT",
    details?: unknown,
): AppError {
    return new AppError(409, message, code, details);
}
