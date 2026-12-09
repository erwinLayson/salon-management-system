export type UserRole = "owner" | "staff";
export type AppointmentStatus = "booked" | "completed" | "cancelled" | "no_show";
export type PaymentMethod = "cash" | "card" | "e_wallet";

export interface AuthUser {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    role: UserRole;
    colorHex: string;
    isActive: boolean;
}

export interface StaffSchedule {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isWorking: boolean;
}

export interface StaffMember extends AuthUser {
    schedules: StaffSchedule[];
    serviceIds: number[];
}

export interface ServiceCategory {
    id: number;
    name: string;
    sortOrder: number;
    isActive: boolean;
}

export interface ServiceItem {
    id: number;
    categoryId: number;
    categoryName: string;
    name: string;
    price: number;
    durationMinutes: number;
    isActive: boolean;
}

export interface ClientProfile {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    birthday: string | null;
    notes: string | null;
    visitCount: number;
    lastVisitAt: string | null;
    createdAt: string;
}

export interface AppointmentServiceItem {
    id: number;
    serviceId: number;
    name: string;
    price: number;
    durationMinutes: number;
}

export interface AppointmentPaymentSummary {
    id: number;
    amount: number;
    method: PaymentMethod;
    receiptNumber: string;
    paidAt: string;
}

export interface Appointment {
    id: number;
    clientId: number | null;
    clientName: string | null;
    clientPhone: string | null;
    clientNotes: string | null;
    staffId: number;
    staffName: string;
    staffColorHex: string;
    startAt: string;
    endAt: string;
    status: AppointmentStatus;
    isWalkIn: boolean;
    notes: string | null;
    totalPrice: number;
    totalDurationMinutes: number;
    services: AppointmentServiceItem[];
    payment: AppointmentPaymentSummary | null;
}

export interface ClientVisit {
    appointmentId: number;
    startAt: string;
    endAt: string;
    status: AppointmentStatus;
    isWalkIn: boolean;
    staffId: number;
    staffName: string;
    notes: string | null;
    services: Array<{
        serviceId: number;
        name: string;
        price: number;
        durationMinutes: number;
    }>;
    payment: AppointmentPaymentSummary | null;
}

export interface Receipt {
    paymentId: number;
    appointmentId: number;
    salonName: string;
    receiptNumber: string;
    paidAt: string;
    method: PaymentMethod;
    amount: number;
    notes: string | null;
    clientName: string;
    clientPhone: string | null;
    staffId: number;
    staffName: string;
    services: Array<{
        name: string;
        price: number;
        durationMinutes: number;
    }>;
}

export interface DailySalesSummary {
    date: string;
    totalSales: number;
    transactionCount: number;
    byMethod: {
        cash: number;
        card: number;
        e_wallet: number;
    };
    appointmentCounts: {
        booked: number;
        completed: number;
        cancelled: number;
        no_show: number;
        walkIn: number;
    };
    receipts: Receipt[];
}
