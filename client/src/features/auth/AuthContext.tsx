import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { apiRequest } from "../../lib/api.ts";
import {
    clearPersistedQueryCache,
    queryClient,
} from "../../lib/queryClient.ts";
import type { AuthUser, StaffSchedule } from "../../types/salon.ts";
import { AuthContext } from "./useAuth.ts";

interface MeResponse {
    user: AuthUser;
    schedules: StaffSchedule[];
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const { data, isLoading } = useQuery<MeResponse | null>({
        queryKey: ["auth", "me"],
        queryFn: async () => {
            try {
                return await apiRequest<MeResponse>("/auth/me");
            } catch {
                return null;
            }
        },
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 5 * 60_000,
    });

    const login = async (identifier: string, password: string) => {
        const res = await apiRequest<MeResponse>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ identifier, password }),
        });
        await queryClient.cancelQueries({ queryKey: ["auth", "me"] });
        queryClient.setQueryData(["auth", "me"], res);
    };

    const logout = async () => {
        try {
            await apiRequest("/auth/logout", { method: "POST" });
        } finally {
            await queryClient.cancelQueries({ queryKey: ["auth", "me"] });
            queryClient.setQueryData(["auth", "me"], null);
            queryClient.removeQueries({
                predicate: (query) => query.queryKey[0] !== "auth",
            });
            clearPersistedQueryCache();
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user: data?.user ?? null,
                schedules: data?.schedules ?? [],
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
