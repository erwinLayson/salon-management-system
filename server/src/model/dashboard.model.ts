import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import type { PaymentMethod } from "../types/index.ts";

interface CountRow extends RowDataPacket {
    cnt: number;
}

interface RevenueRow extends RowDataPacket {
    total: string;
    tx_count: number;
}

interface OutstandingRow extends RowDataPacket {
    total_outstanding: string;
}

interface DailyBucketRow extends RowDataPacket {
    day_key: string;
    total: string;
    tx_count: number;
}

interface MonthBucketRow extends RowDataPacket {
    month_key: string;
    total: string;
    tx_count: number;
}

interface MethodRow extends RowDataPacket {
    method: PaymentMethod;
    total: string;
}

interface PopularServiceRow extends RowDataPacket {
    service_id: number;
    name: string;
    category_name: string;
    booking_count: number;
    paid_revenue: string;
}

interface ClientVisitCountRow extends RowDataPacket {
    client_id: number;
    visit_count: number;
}

interface StaffServiceCountRow extends RowDataPacket {
    service_id: number;
    name: string;
    booking_count: number;
}

export async function queryAdminOverviewCounts(dateStr: string): Promise<{
    todayAppointments: number;
    pendingAppointments: number;
    totalClients: number;
    completedServicesToday: number;
}> {
    const startOfDay = `${dateStr} 00:00:00`;
    const endOfDay = `${dateStr} 23:59:59`;

    const [[todayRows], [pendingRows], [clientRows], [completedRows]] =
        await Promise.all([
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointments
                 WHERE start_at >= ? AND start_at <= ?
                   AND status != 'cancelled'`,
                [startOfDay, endOfDay],
            ),
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointments
                 WHERE start_at >= ?
                   AND status IN ('booked', 'in_progress')`,
                [startOfDay],
            ),
            pool.query<CountRow[]>(`SELECT COUNT(*) AS cnt FROM clients`),
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointments
                 WHERE start_at >= ? AND start_at <= ?
                   AND status = 'completed'`,
                [startOfDay, endOfDay],
            ),
        ]);

    return {
        todayAppointments: Number(todayRows[0]?.cnt ?? 0),
        pendingAppointments: Number(pendingRows[0]?.cnt ?? 0),
        totalClients: Number(clientRows[0]?.cnt ?? 0),
        completedServicesToday: Number(completedRows[0]?.cnt ?? 0),
    };
}

export async function queryRevenueTotalsInRange(
    startDate: string,
    endDate: string,
): Promise<{ revenue: number; transactions: number }> {
    const [rows] = await pool.query<RevenueRow[]>(
        `SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS tx_count
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?`,
        [`${startDate} 00:00:00`, `${endDate} 23:59:59`],
    );
    return {
        revenue: Number(rows[0]?.total ?? 0),
        transactions: Number(rows[0]?.tx_count ?? 0),
    };
}

export async function queryPaymentMethodsInRange(
    startDate: string,
    endDate: string,
): Promise<{ cash: number; card: number; e_wallet: number }> {
    const [rows] = await pool.query<MethodRow[]>(
        `SELECT method, COALESCE(SUM(amount), 0) AS total
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?
         GROUP BY method`,
        [`${startDate} 00:00:00`, `${endDate} 23:59:59`],
    );
    const result = { cash: 0, card: 0, e_wallet: 0 };
    for (const row of rows) {
        result[row.method] = Number(row.total);
    }
    return result;
}

export async function queryTotalOutstandingBalance(): Promise<number> {
    const [rows] = await pool.query<OutstandingRow[]>(
        `SELECT COALESCE(SUM(aps.price_snapshot), 0) AS total_outstanding
         FROM appointments a
         INNER JOIN appointment_services aps ON aps.appointment_id = a.id
         LEFT JOIN payments p ON p.appointment_id = a.id
         WHERE a.status IN ('booked', 'in_progress', 'completed')
           AND p.id IS NULL`,
    );
    return Number(rows[0]?.total_outstanding ?? 0);
}

export async function queryDailyRevenueBuckets(
    startDate: string,
    endDate: string,
): Promise<Array<{ dayKey: string; revenue: number; transactions: number }>> {
    const [rows] = await pool.query<DailyBucketRow[]>(
        `SELECT DATE_FORMAT(paid_at, '%Y-%m-%d') AS day_key,
                COALESCE(SUM(amount), 0) AS total,
                COUNT(*) AS tx_count
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?
         GROUP BY day_key
         ORDER BY day_key ASC`,
        [`${startDate} 00:00:00`, `${endDate} 23:59:59`],
    );
    return rows.map((r) => ({
        dayKey: r.day_key,
        revenue: Number(r.total),
        transactions: Number(r.tx_count),
    }));
}

export async function queryMonthlyRevenueBuckets(
    startDate: string,
    endDate: string,
): Promise<Array<{ monthKey: string; revenue: number; transactions: number }>> {
    const [rows] = await pool.query<MonthBucketRow[]>(
        `SELECT DATE_FORMAT(paid_at, '%Y-%m') AS month_key,
                COALESCE(SUM(amount), 0) AS total,
                COUNT(*) AS tx_count
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?
         GROUP BY month_key
         ORDER BY month_key ASC`,
        [`${startDate} 00:00:00`, `${endDate} 23:59:59`],
    );
    return rows.map((r) => ({
        monthKey: r.month_key,
        revenue: Number(r.total),
        transactions: Number(r.tx_count),
    }));
}

export async function queryPopularServices(
    limit = 6,
): Promise<
    Array<{
        serviceId: number;
        name: string;
        categoryName: string;
        bookingCount: number;
        paidRevenue: number;
    }>
> {
    const [rows] = await pool.query<PopularServiceRow[]>(
        `SELECT
            s.id AS service_id,
            s.name,
            sc.name AS category_name,
            COUNT(*) AS booking_count,
            COALESCE(SUM(CASE WHEN p.id IS NOT NULL THEN aps.price_snapshot ELSE 0 END), 0) AS paid_revenue
         FROM appointment_services aps
         INNER JOIN appointments a ON a.id = aps.appointment_id
         INNER JOIN services s ON s.id = aps.service_id
         INNER JOIN service_categories sc ON sc.id = s.category_id
         LEFT JOIN payments p ON p.appointment_id = a.id
         WHERE a.status != 'cancelled'
         GROUP BY s.id, s.name, sc.name
         ORDER BY booking_count DESC, paid_revenue DESC, s.name ASC
         LIMIT ?`,
        [limit],
    );
    return rows.map((r) => ({
        serviceId: r.service_id,
        name: r.name,
        categoryName: r.category_name,
        bookingCount: Number(r.booking_count),
        paidRevenue: Number(r.paid_revenue),
    }));
}

export async function queryClientVisitCounts(
    clientIds: number[],
    staffId?: number,
): Promise<Map<number, number>> {
    if (clientIds.length === 0) {
        return new Map();
    }
    const staffClause = staffId !== undefined ? "AND staff_id = ?" : "";
    const params: unknown[] =
        staffId !== undefined ? [clientIds, staffId] : [clientIds];
    const [rows] = await pool.query<ClientVisitCountRow[]>(
        `SELECT client_id, COUNT(*) AS visit_count
         FROM appointments
         WHERE client_id IN (?)
           ${staffClause}
           AND status != 'cancelled'
         GROUP BY client_id`,
        params,
    );
    return new Map(rows.map((r) => [r.client_id, Number(r.visit_count)]));
}

export async function queryStaffPerformance(params: {
    staffId: number;
    weekStart: string;
    weekEnd: string;
    monthStart: string;
    monthEnd: string;
}): Promise<{
    completedThisWeek: number;
    completedThisMonth: number;
    servicesPerformedThisMonth: number;
    topPersonalServices: Array<{ serviceId: number; name: string; count: number }>;
}> {
    const [[weekRows], [monthRows], [svcCountRows], [topSvcRows]] =
        await Promise.all([
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointments
                 WHERE staff_id = ?
                   AND status = 'completed'
                   AND start_at >= ? AND start_at <= ?`,
                [
                    params.staffId,
                    `${params.weekStart} 00:00:00`,
                    `${params.weekEnd} 23:59:59`,
                ],
            ),
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointments
                 WHERE staff_id = ?
                   AND status = 'completed'
                   AND start_at >= ? AND start_at <= ?`,
                [
                    params.staffId,
                    `${params.monthStart} 00:00:00`,
                    `${params.monthEnd} 23:59:59`,
                ],
            ),
            pool.query<CountRow[]>(
                `SELECT COUNT(*) AS cnt
                 FROM appointment_services aps
                 INNER JOIN appointments a ON a.id = aps.appointment_id
                 WHERE a.staff_id = ?
                   AND a.status = 'completed'
                   AND a.start_at >= ? AND a.start_at <= ?`,
                [
                    params.staffId,
                    `${params.monthStart} 00:00:00`,
                    `${params.monthEnd} 23:59:59`,
                ],
            ),
            pool.query<StaffServiceCountRow[]>(
                `SELECT s.id AS service_id, s.name, COUNT(*) AS booking_count
                 FROM appointment_services aps
                 INNER JOIN appointments a ON a.id = aps.appointment_id
                 INNER JOIN services s ON s.id = aps.service_id
                 WHERE a.staff_id = ?
                   AND a.status = 'completed'
                   AND a.start_at >= ? AND a.start_at <= ?
                 GROUP BY s.id, s.name
                 ORDER BY booking_count DESC, s.name ASC
                 LIMIT 5`,
                [
                    params.staffId,
                    `${params.monthStart} 00:00:00`,
                    `${params.monthEnd} 23:59:59`,
                ],
            ),
        ]);

    return {
        completedThisWeek: Number(weekRows[0]?.cnt ?? 0),
        completedThisMonth: Number(monthRows[0]?.cnt ?? 0),
        servicesPerformedThisMonth: Number(svcCountRows[0]?.cnt ?? 0),
        topPersonalServices: topSvcRows.map((r) => ({
            serviceId: r.service_id,
            name: r.name,
            count: Number(r.booking_count),
        })),
    };
}
