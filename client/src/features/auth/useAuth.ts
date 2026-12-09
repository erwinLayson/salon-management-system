import { createContext, useContext } from "react";
import type { AuthUser, StaffSchedule } from "../../types/salon.ts";

export interface AuthContextValue {
    user: AuthUser | null;
    schedules: StaffSchedule[];
    isLoading: boolean;
    login: (identifier: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return ctx;
}
