export type UserRole = "owner" | "staff";
export type AppointmentStatus =
    | "booked"
    | "in_progress"
    | "completed"
    | "cancelled"
    | "no_show";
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
    referenceCode: string;
    clientId: number | null;
    clientName: string | null;
    clientPhone: string | null;
    clientEmail: string | null;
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

export interface SalesRangeSummary {
    startDate: string;
    endDate: string;
    totalPaymentsReceived: number;
    outstandingBalance: number;
    transactionCount: number;
    unpaidAppointmentCount: number;
    byMethod: {
        cash: number;
        card: number;
        e_wallet: number;
    };
    appointmentCounts: {
        booked: number;
        in_progress: number;
        completed: number;
        cancelled: number;
        no_show: number;
        walkIn: number;
    };
    receipts: Receipt[];
    unpaidAppointments: Appointment[];
}

export interface RevenueTrendPoint {
    key: string;
    label: string;
    revenue: number;
    transactions: number;
}

export interface AdminDashboardData {
    anchorDate: string;
    period: "daily" | "weekly" | "monthly";
    stats: {
        todayAppointments: number;
        todayRevenue: number;
        pendingAppointments: number;
        totalClients: number;
        completedServicesToday: number;
    };
    revenueAnalytics: {
        period: "daily" | "weekly" | "monthly";
        periodStart: string;
        periodEnd: string;
        dailyRevenue: number;
        weeklyRevenue: number;
        monthlyRevenue: number;
        periodRevenue: number;
        periodTransactions: number;
        outstandingBalance: number;
        byMethod: {
            cash: number;
            card: number;
            e_wallet: number;
        };
        trends: RevenueTrendPoint[];
    };
    upcomingAppointments: Appointment[];
    popularServices: Array<{
        serviceId: number;
        name: string;
        categoryName: string;
        bookingCount: number;
        paidRevenue: number;
    }>;
    recentTransactions: Receipt[];
}

export interface StaffDashboardData {
    anchorDate: string;
    stats: {
        todayAppointments: number;
        completedToday: number;
        upcomingCount: number;
        todayCompletedServices: number;
        workingHoursToday: StaffSchedule | null;
        earningsConfigured: boolean;
    };
    todaySchedule: Appointment[];
    upcomingClients: Array<{
        appointment: Appointment;
        clientPreviousVisits: number;
    }>;
    personalPerformance: {
        completedThisWeek: number;
        completedThisMonth: number;
        servicesPerformedThisMonth: number;
        topPersonalServices: Array<{
            serviceId: number;
            name: string;
            count: number;
        }>;
    };
}
