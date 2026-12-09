import {
    formatLocalDate,
    getDayOfWeek,
    getWeekDateRange,
    parseLocalDateTime,
} from "../helper/dateTime.ts";
import {
    findAppointmentsInRange,
    findUpcomingAppointments,
    type AppointmentDTO,
} from "../model/appointment.model.ts";
import {
    queryAdminOverviewCounts,
    queryClientVisitCounts,
    queryDailyRevenueBuckets,
    queryMonthlyRevenueBuckets,
    queryPaymentMethodsInRange,
    queryPopularServices,
    queryRevenueTotalsInRange,
    queryStaffPerformance,
    queryTotalOutstandingBalance,
} from "../model/dashboard.model.ts";
import { findRecentReceipts, type ReceiptDTO } from "../model/payment.model.ts";
import { findStaffSchedules, type StaffScheduleDTO } from "../model/user.model.ts";
import type { AuthUser } from "../types/index.ts";

export interface RevenueTrendPointDTO {
    key: string;
    label: string;
    revenue: number;
    transactions: number;
}

export interface AdminDashboardDTO {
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
        trends: RevenueTrendPointDTO[];
    };
    upcomingAppointments: AppointmentDTO[];
    popularServices: Array<{
        serviceId: number;
        name: string;
        categoryName: string;
        bookingCount: number;
        paidRevenue: number;
    }>;
    recentTransactions: ReceiptDTO[];
}

export interface StaffDashboardDTO {
    anchorDate: string;
    stats: {
        todayAppointments: number;
        completedToday: number;
        upcomingCount: number;
        todayCompletedServices: number;
        workingHoursToday: StaffScheduleDTO | null;
        earningsConfigured: boolean;
    };
    todaySchedule: AppointmentDTO[];
    upcomingClients: Array<{
        appointment: AppointmentDTO;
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

function shiftDate(dateStr: string, deltaDays: number): string {
    const dt = parseLocalDateTime(`${dateStr} 00:00:00`);
    dt.setDate(dt.getDate() + deltaDays);
    return formatLocalDate(dt);
}

function getMonthRange(dateStr: string): {
    startDate: string;
    endDate: string;
    year: number;
    monthIndex: number;
} {
    const [year = 1970, month = 1] = dateStr.split("-").map(Number);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    return {
        startDate: formatLocalDate(start),
        endDate: formatLocalDate(end),
        year,
        monthIndex: month - 1,
    };
}

function formatShortDate(dateStr: string): string {
    const dt = parseLocalDateTime(`${dateStr} 00:00:00`);
    return dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
}

function formatMonthLabel(year: number, monthIndex: number): string {
    const dt = new Date(year, monthIndex, 1);
    return dt.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
    });
}

export async function getAdminDashboard(
    period: "daily" | "weekly" | "monthly",
    dateInput?: string,
): Promise<AdminDashboardDTO> {
    const anchorDate = dateInput ?? formatLocalDate(new Date());
    const weekRange = getWeekDateRange(anchorDate);
    const monthRange = getMonthRange(anchorDate);

    // Determine chart window + trend buckets strictly from actual payment timestamps
    let periodStart = anchorDate;
    const periodEnd = anchorDate;
    if (period === "daily") {
        periodStart = shiftDate(anchorDate, -13);
    } else if (period === "weekly") {
        periodStart = shiftDate(weekRange.startDate, -7 * 7);
    } else {
        const sixMonthsBack = new Date(
            monthRange.year,
            monthRange.monthIndex - 5,
            1,
        );
        periodStart = formatLocalDate(sixMonthsBack);
    }

    const [
        counts,
        dailyTotals,
        weeklyTotals,
        monthlyTotals,
        periodTotals,
        byMethod,
        outstandingBalance,
        upcomingAppointments,
        popularServices,
        recentTransactions,
    ] = await Promise.all([
        queryAdminOverviewCounts(anchorDate),
        queryRevenueTotalsInRange(anchorDate, anchorDate),
        queryRevenueTotalsInRange(weekRange.startDate, weekRange.endDate),
        queryRevenueTotalsInRange(monthRange.startDate, monthRange.endDate),
        queryRevenueTotalsInRange(periodStart, periodEnd),
        queryPaymentMethodsInRange(periodStart, periodEnd),
        queryTotalOutstandingBalance(),
        findUpcomingAppointments({
            fromDateTime: `${anchorDate} 00:00:00`,
            limit: 8,
        }),
        queryPopularServices(6),
        findRecentReceipts(8),
    ]);

    const trends: RevenueTrendPointDTO[] = [];

    if (period === "daily") {
        const buckets = await queryDailyRevenueBuckets(periodStart, periodEnd);
        const byDay = new Map(buckets.map((b) => [b.dayKey, b]));
        for (let i = 13; i >= 0; i -= 1) {
            const d = shiftDate(anchorDate, -i);
            const hit = byDay.get(d);
            trends.push({
                key: d,
                label: formatShortDate(d),
                revenue: hit?.revenue ?? 0,
                transactions: hit?.transactions ?? 0,
            });
        }
    } else if (period === "weekly") {
        const buckets = await queryDailyRevenueBuckets(
            periodStart,
            weekRange.endDate,
        );
        for (let w = 7; w >= 0; w -= 1) {
            const wkStart = shiftDate(weekRange.startDate, -w * 7);
            const wkEnd = shiftDate(wkStart, 6);
            let revenue = 0;
            let transactions = 0;
            for (const b of buckets) {
                if (b.dayKey >= wkStart && b.dayKey <= wkEnd) {
                    revenue += b.revenue;
                    transactions += b.transactions;
                }
            }
            trends.push({
                key: wkStart,
                label: formatShortDate(wkStart),
                revenue,
                transactions,
            });
        }
    } else {
        const buckets = await queryMonthlyRevenueBuckets(
            periodStart,
            monthRange.endDate,
        );
        const byMonth = new Map(buckets.map((b) => [b.monthKey, b]));
        for (let m = 5; m >= 0; m -= 1) {
            const dt = new Date(
                monthRange.year,
                monthRange.monthIndex - m,
                1,
            );
            const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
            const hit = byMonth.get(key);
            trends.push({
                key,
                label: formatMonthLabel(dt.getFullYear(), dt.getMonth()),
                revenue: hit?.revenue ?? 0,
                transactions: hit?.transactions ?? 0,
            });
        }
    }

    return {
        anchorDate,
        period,
        stats: {
            todayAppointments: counts.todayAppointments,
            todayRevenue: dailyTotals.revenue,
            pendingAppointments: counts.pendingAppointments,
            totalClients: counts.totalClients,
            completedServicesToday: counts.completedServicesToday,
        },
        revenueAnalytics: {
            period,
            periodStart,
            periodEnd,
            dailyRevenue: dailyTotals.revenue,
            weeklyRevenue: weeklyTotals.revenue,
            monthlyRevenue: monthlyTotals.revenue,
            periodRevenue: periodTotals.revenue,
            periodTransactions: periodTotals.transactions,
            outstandingBalance,
            byMethod,
            trends,
        },
        upcomingAppointments,
        popularServices,
        recentTransactions,
    };
}

export async function getStaffDashboard(
    actor: AuthUser,
    dateInput?: string,
): Promise<StaffDashboardDTO> {
    const anchorDate = dateInput ?? formatLocalDate(new Date());
    const weekRange = getWeekDateRange(anchorDate);
    const monthRange = getMonthRange(anchorDate);
    const dayOfWeek = getDayOfWeek(anchorDate);

    const [todaySchedule, upcomingList, schedules, performance] =
        await Promise.all([
            findAppointmentsInRange({
                startDateTime: `${anchorDate} 00:00:00`,
                endDateTime: `${anchorDate} 23:59:59`,
                staffId: actor.id,
            }),
            findUpcomingAppointments({
                fromDateTime: `${anchorDate} 00:00:00`,
                limit: 8,
                staffId: actor.id,
            }),
            findStaffSchedules(actor.id),
            queryStaffPerformance({
                staffId: actor.id,
                weekStart: weekRange.startDate,
                weekEnd: weekRange.endDate,
                monthStart: monthRange.startDate,
                monthEnd: monthRange.endDate,
            }),
        ]);

    const activeToday = todaySchedule.filter((a) => a.status !== "cancelled");
    const completedTodayList = todaySchedule.filter(
        (a) => a.status === "completed",
    );
    const todayCompletedServices = completedTodayList.reduce(
        (sum, a) => sum + a.services.length,
        0,
    );

    const clientIds = Array.from(
        new Set(
            upcomingList
                .map((a) => a.clientId)
                .filter((id): id is number => id !== null),
        ),
    );
    const visitCountMap = await queryClientVisitCounts(clientIds, actor.id);

    const upcomingClients = upcomingList.map((appointment) => ({
        appointment,
        clientPreviousVisits:
            appointment.clientId !== null
                ? (visitCountMap.get(appointment.clientId) ?? 0)
                : 0,
    }));

    const workingHoursToday =
        schedules.find((s) => s.dayOfWeek === dayOfWeek) ?? null;

    return {
        anchorDate,
        stats: {
            todayAppointments: activeToday.length,
            completedToday: completedTodayList.length,
            upcomingCount: upcomingList.length,
            todayCompletedServices,
            workingHoursToday,
            earningsConfigured: false,
        },
        todaySchedule,
        upcomingClients,
        personalPerformance: performance,
    };
}
