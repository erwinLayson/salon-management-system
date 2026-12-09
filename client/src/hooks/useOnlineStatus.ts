import { useEffect, useState } from "react";
import {
    flushOfflineQueue,
    getOfflineQueue,
    subscribeOfflineQueue,
    type QueuedMutation,
} from "../lib/offlineQueue.ts";

export function useOnlineStatus() {
    const [isOnline, setIsOnline] = useState<boolean>(() =>
        typeof navigator !== "undefined" ? navigator.onLine : true,
    );
    const [queue, setQueue] = useState<QueuedMutation[]>(() => getOfflineQueue());
    const [syncErrors, setSyncErrors] = useState<string[]>([]);

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            void flushOfflineQueue().then((result) => {
                if (result.failedErrors.length > 0) {
                    setSyncErrors(result.failedErrors);
                }
            });
        };
        const handleOffline = () => setIsOnline(false);

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);
        const unsubscribe = subscribeOfflineQueue(setQueue);

        if (navigator.onLine && getOfflineQueue().length > 0) {
            void flushOfflineQueue().then((result) => {
                if (result.failedErrors.length > 0) {
                    setSyncErrors(result.failedErrors);
                }
            });
        }

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
            unsubscribe();
        };
    }, []);

    const syncNow = async () => {
        const result = await flushOfflineQueue();
        setSyncErrors(result.failedErrors);
        return result;
    };

    const dismissSyncErrors = () => setSyncErrors([]);

    return {
        isOnline,
        pendingQueue: queue,
        syncErrors,
        syncNow,
        dismissSyncErrors,
    };
}
