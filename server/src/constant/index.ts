export const ROLES = {
    OWNER: "owner",
    STAFF: "staff",
} as const;

export const APPOINTMENT_STATUSES = {
    BOOKED: "booked",
    IN_PROGRESS: "in_progress",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    NO_SHOW: "no_show",
} as const;

export const PAYMENT_METHODS = {
    CASH: "cash",
    CARD: "card",
    E_WALLET: "e_wallet",
} as const;

export const SALON_DISPLAY_NAME = "SalonEase Studio";
