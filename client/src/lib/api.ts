import { apiPath } from "../config/api.ts";

export { API_BASE_URL, SERVER_URL, apiPath } from "../config/api.ts";

export class ApiError extends Error {
    public readonly status: number;
    public readonly code: string;
    public readonly details?: unknown;

    constructor(
        status: number,
        message: string,
        code = "API_ERROR",
        details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export function generateClientRequestId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = Math.floor(Math.random() * 16);
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

interface ApiEnvelope<T> {
    success: boolean;
    message?: string;
    code?: string;
    details?: unknown;
    data?: T;
}

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const response = await fetch(apiPath(path), {
        credentials: "include",
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers,
        },
        ...options,
    });

    const json = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

    if (!response.ok || !json?.success) {
        throw new ApiError(
            response.status,
            json?.message ?? "Request failed. Please try again.",
            json?.code ?? "API_ERROR",
            json?.details,
        );
    }

    return json.data as T;
}

export function isNetworkOfflineError(error: unknown): boolean {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
        return true;
    }
    return error instanceof TypeError;
}
