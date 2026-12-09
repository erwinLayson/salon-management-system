import type { APPOINTMENT_STATUSES, PAYMENT_METHODS, ROLES } from "../constant/index.ts";

export type UserRole = (typeof ROLES)[keyof typeof ROLES];
export type AppointmentStatus =
    (typeof APPOINTMENT_STATUSES)[keyof typeof APPOINTMENT_STATUSES];
export type PaymentMethod =
    (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export interface AuthUser {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    role: UserRole;
    colorHex: string;
    isActive: boolean;
}

export interface JwtPayload {
    sub: number;
    role: UserRole;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}
