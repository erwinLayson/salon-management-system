import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import { SALON_DISPLAY_NAME } from "../constant/index.ts";
import type { PaymentMethod } from "../types/index.ts";
import {
    findUnpaidAppointmentsInRange,
    type AppointmentDTO,
} from "./appointment.model.ts";

type DbConn = Pool | PoolConnection;

export interface ReceiptDTO {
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

export interface DailySalesSummaryDTO {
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
    receipts: ReceiptDTO[];
}

export interface SalesRangeSummaryDTO {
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
    receipts: ReceiptDTO[];
    unpaidAppointments: AppointmentDTO[];
}

interface PaymentJoinRow extends RowDataPacket {
    payment_id: number;
    appointment_id: number;
    receipt_number: string;
    paid_at: string;
    method: PaymentMethod;
    amount: string;
    notes: string | null;
    client_name: string | null;
    client_phone: string | null;
    staff_id: number;
    staff_name: string;
}

interface ReceiptServiceRow extends RowDataPacket {
    appointment_id: number;
    service_name_snapshot: string;
    price_snapshot: string;
    duration_minutes_snapshot: number;
}

interface MethodTotalRow extends RowDataPacket {
    method: PaymentMethod;
    total_amount: string;
    tx_count: number;
}

interface ApptCountRow extends RowDataPacket {
    booked_count: number;
    in_progress_count: number;
    completed_count: number;
    cancelled_count: number;
    no_show_count: number;
    walk_in_count: number;
}

async function hydrateReceipts(
    rows: PaymentJoinRow[],
    conn: DbConn = pool,
): Promise<ReceiptDTO[]> {
    if (rows.length === 0) {
        return [];
    }

    const appointmentIds = rows.map((r) => r.appointment_id);
    const [serviceRows] = await conn.query<ReceiptServiceRow[]>(
        `SELECT appointment_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot
         FROM appointment_services
         WHERE appointment_id IN (?)
         ORDER BY id ASC`,
        [appointmentIds],
    );

    const servicesByAppt = new Map<number, ReceiptDTO["services"]>();
    for (const s of serviceRows) {
        const list = servicesByAppt.get(s.appointment_id) ?? [];
        list.push({
            name: s.service_name_snapshot,
            price: Number(s.price_snapshot),
            durationMinutes: s.duration_minutes_snapshot,
        });
        servicesByAppt.set(s.appointment_id, list);
    }

    return rows.map((r) => ({
        paymentId: r.payment_id,
        appointmentId: r.appointment_id,
        salonName: SALON_DISPLAY_NAME,
        receiptNumber: r.receipt_number,
        paidAt: r.paid_at,
        method: r.method,
        amount: Number(r.amount),
        notes: r.notes,
        clientName: r.client_name ?? "Walk-in Client",
        clientPhone: r.client_phone,
        staffId: r.staff_id,
        staffName: r.staff_name,
        services: servicesByAppt.get(r.appointment_id) ?? [],
    }));
}

const RECEIPT_SELECT = `
    SELECT
        p.id AS payment_id,
        p.appointment_id,
        p.receipt_number,
        p.paid_at,
        p.method,
        p.amount,
        p.notes,
        c.name AS client_name,
        c.phone AS client_phone,
        a.staff_id,
        u.name AS staff_name
    FROM payments p
    INNER JOIN appointments a ON a.id = p.appointment_id
    INNER JOIN users u ON u.id = a.staff_id
    LEFT JOIN clients c ON c.id = a.client_id
`;

export async function findRecentReceipts(
    limit = 8,
): Promise<ReceiptDTO[]> {
    const [rows] = await pool.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT}
         ORDER BY p.paid_at DESC, p.id DESC
         LIMIT ?`,
        [limit],
    );
    return hydrateReceipts(rows);
}

export async function findReceiptByPaymentId(
    paymentId: number,
    conn: DbConn = pool,
): Promise<ReceiptDTO | null> {
    const [rows] = await conn.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT} WHERE p.id = ? LIMIT 1`,
        [paymentId],
    );
    const receipts = await hydrateReceipts(rows, conn);
    return receipts[0] ?? null;
}

export async function findReceiptByAppointmentId(
    appointmentId: number,
    conn: DbConn = pool,
): Promise<ReceiptDTO | null> {
    const [rows] = await conn.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT} WHERE p.appointment_id = ? LIMIT 1`,
        [appointmentId],
    );
    const receipts = await hydrateReceipts(rows, conn);
    return receipts[0] ?? null;
}

export async function findReceiptByClientRequestId(
    clientRequestId: string,
    conn: DbConn = pool,
): Promise<ReceiptDTO | null> {
    const [rows] = await conn.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT} WHERE p.client_request_id = ? LIMIT 1`,
        [clientRequestId],
    );
    const receipts = await hydrateReceipts(rows, conn);
    return receipts[0] ?? null;
}

export async function insertPayment(
    conn: PoolConnection,
    input: {
        appointmentId: number;
        amount: number;
        method: PaymentMethod;
        receiptNumber: string;
        paidAt: string;
        recordedBy: number;
        notes: string | null;
        clientRequestId: string | null;
    },
): Promise<number> {
    const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO payments
            (appointment_id, amount, method, receipt_number, paid_at, recorded_by, notes, client_request_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            input.appointmentId,
            input.amount,
            input.method,
            input.receiptNumber,
            input.paidAt,
            input.recordedBy,
            input.notes,
            input.clientRequestId,
        ],
    );
    return result.insertId;
}

export async function getDailySalesSummary(
    dateStr: string,
): Promise<DailySalesSummaryDTO> {
    const startOfDay = `${dateStr} 00:00:00`;
    const endOfDay = `${dateStr} 23:59:59`;

    const [methodRows] = await pool.query<MethodTotalRow[]>(
        `SELECT method, COALESCE(SUM(amount), 0) AS total_amount, COUNT(*) AS tx_count
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?
         GROUP BY method`,
        [startOfDay, endOfDay],
    );

    const byMethod = {
        cash: 0,
        card: 0,
        e_wallet: 0,
    };
    let totalSales = 0;
    let transactionCount = 0;

    for (const row of methodRows) {
        const amt = Number(row.total_amount);
        byMethod[row.method] = amt;
        totalSales += amt;
        transactionCount += Number(row.tx_count);
    }

    const [apptCountRows] = await pool.query<ApptCountRow[]>(
        `SELECT
            COALESCE(SUM(status = 'booked'), 0) AS booked_count,
            COALESCE(SUM(status = 'completed'), 0) AS completed_count,
            COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_count,
            COALESCE(SUM(status = 'no_show'), 0) AS no_show_count,
            COALESCE(SUM(is_walk_in = 1 AND status != 'cancelled'), 0) AS walk_in_count
         FROM appointments
         WHERE start_at >= ? AND start_at <= ?`,
        [startOfDay, endOfDay],
    );

    const counts = apptCountRows[0];

    const [receiptRows] = await pool.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT}
         WHERE p.paid_at >= ? AND p.paid_at <= ?
         ORDER BY p.paid_at DESC, p.id DESC`,
        [startOfDay, endOfDay],
    );

    const receipts = await hydrateReceipts(receiptRows);

    return {
        date: dateStr,
        totalSales,
        transactionCount,
        byMethod,
        appointmentCounts: {
            booked: Number(counts?.booked_count ?? 0),
            completed: Number(counts?.completed_count ?? 0),
            cancelled: Number(counts?.cancelled_count ?? 0),
            no_show: Number(counts?.no_show_count ?? 0),
            walkIn: Number(counts?.walk_in_count ?? 0),
        },
        receipts,
    };
}

export async function getSalesRangeSummary(
    startDate: string,
    endDate: string,
): Promise<SalesRangeSummaryDTO> {
    const startDateTime = `${startDate} 00:00:00`;
    const endDateTime = `${endDate} 23:59:59`;

    const [methodRows] = await pool.query<MethodTotalRow[]>(
        `SELECT method, COALESCE(SUM(amount), 0) AS total_amount, COUNT(*) AS tx_count
         FROM payments
         WHERE paid_at >= ? AND paid_at <= ?
         GROUP BY method`,
        [startDateTime, endDateTime],
    );

    const byMethod = { cash: 0, card: 0, e_wallet: 0 };
    let totalPaymentsReceived = 0;
    let transactionCount = 0;

    for (const row of methodRows) {
        const amt = Number(row.total_amount);
        byMethod[row.method] = amt;
        totalPaymentsReceived += amt;
        transactionCount += Number(row.tx_count);
    }

    const [apptCountRows] = await pool.query<ApptCountRow[]>(
        `SELECT
            COALESCE(SUM(status = 'booked'), 0) AS booked_count,
            COALESCE(SUM(status = 'in_progress'), 0) AS in_progress_count,
            COALESCE(SUM(status = 'completed'), 0) AS completed_count,
            COALESCE(SUM(status = 'cancelled'), 0) AS cancelled_count,
            COALESCE(SUM(status = 'no_show'), 0) AS no_show_count,
            COALESCE(SUM(is_walk_in = 1 AND status != 'cancelled'), 0) AS walk_in_count
         FROM appointments
         WHERE start_at >= ? AND start_at <= ?`,
        [startDateTime, endDateTime],
    );

    const counts = apptCountRows[0];

    const [receiptRows] = await pool.query<PaymentJoinRow[]>(
        `${RECEIPT_SELECT}
         WHERE p.paid_at >= ? AND p.paid_at <= ?
         ORDER BY p.paid_at DESC, p.id DESC`,
        [startDateTime, endDateTime],
    );

    const [receipts, unpaidAppointments] = await Promise.all([
        hydrateReceipts(receiptRows),
        findUnpaidAppointmentsInRange(startDateTime, endDateTime),
    ]);

    const outstandingBalance = unpaidAppointments.reduce(
        (sum, appt) => sum + appt.totalPrice,
        0,
    );

    return {
        startDate,
        endDate,
        totalPaymentsReceived,
        outstandingBalance,
        transactionCount,
        unpaidAppointmentCount: unpaidAppointments.length,
        byMethod,
        appointmentCounts: {
            booked: Number(counts?.booked_count ?? 0),
            in_progress: Number(counts?.in_progress_count ?? 0),
            completed: Number(counts?.completed_count ?? 0),
            cancelled: Number(counts?.cancelled_count ?? 0),
            no_show: Number(counts?.no_show_count ?? 0),
            walkIn: Number(counts?.walk_in_count ?? 0),
        },
        receipts,
        unpaidAppointments,
    };
}
