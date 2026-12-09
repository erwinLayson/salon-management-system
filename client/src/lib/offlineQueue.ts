import { apiRequest, isNetworkOfflineError } from "./api.ts";
import { queryClient } from "./queryClient.ts";

const QUEUE_KEY = "salonease_offline_queue_v1";

export interface QueuedMutation {
    id: string;
    label: string;
    path: string;
    method: "POST" | "PATCH";
    body: unknown;
    createdAt: string;
}

type Listener = (items: QueuedMutation[]) => void;
const listeners = new Set<Listener>();

function readQueue(): QueuedMutation[] {
    try {
        const raw = localStorage.getItem(QUEUE_KEY);
        return raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
    } catch {
        return [];
    }
}

function writeQueue(items: QueuedMutation[]): void {
    try {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
    } catch {
        // ignore storage errors
    }
    for (const listener of listeners) {
        listener(items);
    }
}

export function getOfflineQueue(): QueuedMutation[] {
    return readQueue();
}

export function subscribeOfflineQueue(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function enqueueOfflineMutation(item: QueuedMutation): void {
    const current = readQueue();
    current.push(item);
    writeQueue(current);
}

let flushing = false;

export async function flushOfflineQueue(): Promise<{
    sent: number;
    failedErrors: string[];
}> {
    if (flushing || (typeof navigator !== "undefined" && !navigator.onLine)) {
        return { sent: 0, failedErrors: [] };
    }
    const queue = readQueue();
    if (queue.length === 0) {
        return { sent: 0, failedErrors: [] };
    }

    flushing = true;
    const remaining: QueuedMutation[] = [];
    const failedErrors: string[] = [];
    let sent = 0;

    try {
        for (let i = 0; i < queue.length; i++) {
            const item = queue[i]!;
            try {
                await apiRequest(item.path, {
                    method: item.method,
                    body: JSON.stringify(item.body),
                });
                sent += 1;
            } catch (err) {
                if (isNetworkOfflineError(err)) {
                    remaining.push(...queue.slice(i));
                    break;
                }
                failedErrors.push(
                    `${item.label}: ${err instanceof Error ? err.message : "Could not send"}`,
                );
            }
        }
        writeQueue(remaining);
        if (sent > 0) {
            await queryClient.invalidateQueries();
        }
        return { sent, failedErrors };
    } finally {
        flushing = false;
    }
}
