import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api.ts";

const CACHE_STORAGE_KEY = "salonease_query_cache_v1";

interface PersistedEntry {
    queryKey: readonly unknown[];
    data: unknown;
    updatedAt: number;
}

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 60_000,
            gcTime: 24 * 60 * 60 * 1000,
            refetchOnWindowFocus: true,
            retry(failureCount, error) {
                if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
                    return false;
                }
                if (typeof navigator !== "undefined" && !navigator.onLine) {
                    return false;
                }
                return failureCount < 1;
            },
        },
    },
});

/**
 * Hydrates cached read queries from localStorage on startup so schedules,
 * client profiles, and services stay visible on weak or dropped internet.
 */
export function hydrateQueryCache(): void {
    try {
        const raw = localStorage.getItem(CACHE_STORAGE_KEY);
        if (!raw) return;
        const entries = JSON.parse(raw) as PersistedEntry[];
        const maxAgeMs = 24 * 60 * 60 * 1000;
        const now = Date.now();
        for (const entry of entries) {
            if (now - entry.updatedAt <= maxAgeMs && entry.data !== undefined) {
                queryClient.setQueryData(entry.queryKey, entry.data);
            }
        }
    } catch {
        // Ignore corrupted cache
    }
}

export function clearPersistedQueryCache(): void {
    try {
        localStorage.removeItem(CACHE_STORAGE_KEY);
    } catch {
        // Ignore storage restrictions
    }
}

let persistTimer: number | null = null;

export function startQueryCachePersistence(): () => void {
    return queryClient.getQueryCache().subscribe(() => {
        if (persistTimer !== null) {
            window.clearTimeout(persistTimer);
        }
        persistTimer = window.setTimeout(() => {
            try {
                const queries = queryClient.getQueryCache().getAll();
                const serializable: PersistedEntry[] = [];
                for (const q of queries) {
                    const firstKey = q.queryKey[0];
                    if (
                        q.state.status === "success" &&
                        firstKey !== "auth" &&
                        q.state.data !== undefined
                    ) {
                        serializable.push({
                            queryKey: q.queryKey,
                            data: q.state.data,
                            updatedAt: q.state.dataUpdatedAt,
                        });
                    }
                }
                localStorage.setItem(
                    CACHE_STORAGE_KEY,
                    JSON.stringify(serializable.slice(0, 40)),
                );
            } catch {
                // Ignore quota exceeded errors
            }
        }, 500);
    });
}
