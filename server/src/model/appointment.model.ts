import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import type { AppointmentStatus, PaymentMethod } from "../types/index.ts";

type DbConn = Pool | PoolConnection;

export interface AppointmentServiceSnapshotDTO {
    id: number;
    serviceId: number;
    name: string;
    price: number;
    durationMinutes: number;
}

export interface AppointmentDTO {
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
    services: AppointmentServiceSnapshotDTO[];
    payment: {
        id: number;
        amount: number;
        method: PaymentMethod;
        receiptNumber: string;
        paidAt: string;
    } | null;
}

interface AppointmentRow extends RowDataPacket {
    id: number;
    client_id: number | null;
    client_name: string | null;
    client_phone: string | null;
    client_email: string | null;
    client_notes: string | null;
    staff_id: number;
    staff_name: string;
    staff_color_hex: string;
    start_at: string;
    end_at: string;
    status: AppointmentStatus;
    is_walk_in: number;
    notes: string | null;
    payment_id: number | null;
    payment_amount: string | null;
    payment_method: PaymentMethod | null;
    receipt_number: string | null;
    paid_at: string | null;
}

interface AppointmentServiceRow extends RowDataPacket {
    id: number;
    appointment_id: number;
    service_id: number;
    service_name_snapshot: string;
    price_snapshot: string;
    duration_minutes_snapshot: number;
}

interface ConflictRow extends RowDataPacket {
    id: number;
    start_at: string;
    end_at: string;
    staff_name: string;
}

interface IdRow extends RowDataPacket {
    id: number;
}

async function hydrateAppointments(
    rows: AppointmentRow[],
    conn: DbConn = pool,
): Promise<AppointmentDTO[]> {
    if (rows.length === 0) {
        return [];
    }

    const ids = rows.map((r) => r.id);
    const [serviceRows] = await conn.query<AppointmentServiceRow[]>(
        `SELECT id, appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot
         FROM appointment_services
         WHERE appointment_id IN (?)
         ORDER BY id ASC`,
        [ids],
    );

    const servicesByAppt = new Map<number, AppointmentServiceSnapshotDTO[]>();
    for (const s of serviceRows) {
        const list = servicesByAppt.get(s.appointment_id) ?? [];
        list.push({
            id: s.id,
            serviceId: s.service_id,
            name: s.service_name_snapshot,
            price: Number(s.price_snapshot),
            durationMinutes: s.duration_minutes_snapshot,
        });
        servicesByAppt.set(s.appointment_id, list);
    }

    return rows.map((r) => {
        const services = servicesByAppt.get(r.id) ?? [];
        const totalPrice = services.reduce((acc, s) => acc + s.price, 0);
        const totalDurationMinutes = services.reduce(
            (acc, s) => acc + s.durationMinutes,
            0,
        );

        return {
            id: r.id,
            referenceCode: `BK-${String(r.id).padStart(5, "0")}`,
            clientId: r.client_id,
            clientName: r.client_name,
            clientPhone: r.client_phone,
            clientEmail: r.client_email,
            clientNotes: r.client_notes,
            staffId: r.staff_id,
            staffName: r.staff_name,
            staffColorHex: r.staff_color_hex,
            startAt: r.start_at,
            endAt: r.end_at,
            status: r.status,
            isWalkIn: r.is_walk_in === 1,
            notes: r.notes,
            totalPrice,
            totalDurationMinutes,
            services,
            payment:
                r.payment_id !== null &&
                r.payment_amount !== null &&
                r.payment_method !== null &&
                r.receipt_number !== null &&
                r.paid_at !== null
                    ? {
                          id: r.payment_id,
                          amount: Number(r.payment_amount),
                          method: r.payment_method,
                          receiptNumber: r.receipt_number,
                          paidAt: r.paid_at,
                      }
                    : null,
        };
    });
}

const APPOINTMENT_SELECT = `
    SELECT
        a.id,
        a.client_id,
        c.name AS client_name,
        c.phone AS client_phone,
        c.email AS client_email,
        c.notes AS client_notes,
        a.staff_id,
        u.name AS staff_name,
        u.color_hex AS staff_color_hex,
        a.start_at,
        a.end_at,
        a.status,
        a.is_walk_in,
        a.notes,
        p.id AS payment_id,
        p.amount AS payment_amount,
        p.method AS payment_method,
        p.receipt_number,
        p.paid_at
    FROM appointments a
    INNER JOIN users u ON u.id = a.staff_id
    LEFT JOIN clients c ON c.id = a.client_id
    LEFT JOIN payments p ON p.appointment_id = a.id
`;

export async function findAppointmentsInRange(params: {
    startDateTime: string;
    endDateTime: string;
    staffId?: number;
}): Promise<AppointmentDTO[]> {
    const conditions = ["a.start_at >= ?", "a.start_at <= ?"];
    const queryParams: unknown[] = [params.startDateTime, params.endDateTime];

    if (params.staffId !== undefined) {
        conditions.push("a.staff_id = ?");
        queryParams.push(params.staffId);
    }

    const [rows] = await pool.query<AppointmentRow[]>(
        `${APPOINTMENT_SELECT}
         WHERE ${conditions.join(" AND ")}
         ORDER BY a.start_at ASC, a.id ASC`,
        queryParams,
    );

    return hydrateAppointments(rows);
}

export async function findAppointmentById(
    id: number,
    conn: DbConn = pool,
): Promise<AppointmentDTO | null> {
    const [rows] = await conn.query<AppointmentRow[]>(
        `${APPOINTMENT_SELECT}
         WHERE a.id = ?
         LIMIT 1`,
        [id],
    );
    const hydrated = await hydrateAppointments(rows, conn);
    return hydrated[0] ?? null;
}

export async function findAppointmentByClientRequestId(
    clientRequestId: string,
    conn: DbConn = pool,
): Promise<AppointmentDTO | null> {
    const [rows] = await conn.query<IdRow[]>(
        `SELECT id FROM appointments WHERE client_request_id = ? LIMIT 1`,
        [clientRequestId],
    );
    const row = rows[0];
    if (!row) {
        return null;
    }
    return findAppointmentById(row.id, conn);
}

export async function findOverlappingBookedAppointment(
    conn: PoolConnection,
    input: {
        staffId: number;
        startAt: string;
        endAt: string;
        excludeAppointmentId?: number;
    },
): Promise<ConflictRow | null> {
    const excludeClause =
        input.excludeAppointmentId !== undefined ? "AND a.id != ?" : "";
    const params: unknown[] = [input.staffId, input.endAt, input.startAt];
    if (input.excludeAppointmentId !== undefined) {
        params.push(input.excludeAppointmentId);
    }

    const [rows] = await conn.query<ConflictRow[]>(
        `SELECT a.id, a.start_at, a.end_at, u.name AS staff_name
         FROM appointments a
         INNER JOIN users u ON u.id = a.staff_id
         WHERE a.staff_id = ?
           AND a.status IN ('booked', 'in_progress')
           AND a.start_at < ?
           AND a.end_at > ?
           ${excludeClause}
         LIMIT 1
         FOR UPDATE`,
        params,
    );

    return rows[0] ?? null;
}

export interface BookedSlotRow extends RowDataPacket {
    staff_id: number;
    start_at: string;
    end_at: string;
}

export async function findBookedSlotsForDate(
    dateStr: string,
    staffIds: number[],
): Promise<BookedSlotRow[]> {
    if (staffIds.length === 0) {
        return [];
    }
    const [rows] = await pool.query<BookedSlotRow[]>(
        `SELECT staff_id, start_at, end_at
         FROM appointments
         WHERE staff_id IN (?)
           AND status IN ('booked', 'in_progress')
           AND start_at < ?
           AND end_at > ?
         ORDER BY start_at ASC`,
        [staffIds, `${dateStr} 23:59:59`, `${dateStr} 00:00:00`],
    );
    return rows;
}

export async function insertAppointment(
    conn: PoolConnection,
    input: {
        clientId: number | null;
        staffId: number;
        startAt: string;
        endAt: string;
        isWalkIn: boolean;
        notes: string | null;
        clientRequestId: string | null;
        createdBy: number | null;
    },
): Promise<number> {
    const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO appointments
            (client_id, staff_id, start_at, end_at, status, is_walk_in, notes, client_request_id, created_by)
         VALUES (?, ?, ?, ?, 'booked', ?, ?, ?, ?)`,
        [
            input.clientId,
            input.staffId,
            input.startAt,
            input.endAt,
            input.isWalkIn ? 1 : 0,
            input.notes,
            input.clientRequestId,
            input.createdBy,
        ],
    );
    return result.insertId;
}

export async function replaceAppointmentServices(
    conn: PoolConnection,
    appointmentId: number,
    services: Array<{
        serviceId: number;
        name: string;
        price: number;
        durationMinutes: number;
    }>,
): Promise<void> {
    await conn.query("DELETE FROM appointment_services WHERE appointment_id = ?", [
        appointmentId,
    ]);

    if (services.length === 0) {
        return;
    }

    const rows = services.map((s) => [
        appointmentId,
        s.serviceId,
        s.name,
        s.price,
        s.durationMinutes,
    ]);

    await conn.query(
        `INSERT INTO appointment_services
            (appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot)
         VALUES ?`,
        [rows],
    );
}

export async function updateAppointmentRow(
    conn: PoolConnection,
    id: number,
    fields: {
        clientId?: number | null;
        staffId?: number;
        startAt?: string;
        endAt?: string;
        notes?: string | null;
    },
): Promise<void> {
    const updates: string[] = [];
    const params: unknown[] = [];

    if (fields.clientId !== undefined) {
        updates.push("client_id = ?");
        params.push(fields.clientId);
    }
    if (fields.staffId !== undefined) {
        updates.push("staff_id = ?");
        params.push(fields.staffId);
    }
    if (fields.startAt !== undefined) {
        updates.push("start_at = ?");
        params.push(fields.startAt);
    }
    if (fields.endAt !== undefined) {
        updates.push("end_at = ?");
        params.push(fields.endAt);
    }
    if (fields.notes !== undefined) {
        updates.push("notes = ?");
        params.push(fields.notes);
    }

    if (updates.length === 0) {
        return;
    }

    params.push(id);
    await conn.query(
        `UPDATE appointments SET ${updates.join(", ")} WHERE id = ?`,
        params,
    );
}

export async function updateAppointmentStatusRow(
    id: number,
    status: AppointmentStatus,
    conn: DbConn = pool,
): Promise<void> {
    await conn.query(`UPDATE appointments SET status = ? WHERE id = ?`, [
        status,
        id,
    ]);
}

export async function findAppointmentsByStaff(
    staffId: number,
    limit = 40,
): Promise<AppointmentDTO[]> {
    const [rows] = await pool.query<AppointmentRow[]>(
        `${APPOINTMENT_SELECT}
         WHERE a.staff_id = ?
         ORDER BY a.start_at DESC, a.id DESC
         LIMIT ?`,
        [staffId, limit],
    );
    return hydrateAppointments(rows);
}

export async function findUpcomingAppointments(params: {
    fromDateTime: string;
    limit?: number;
    staffId?: number;
}): Promise<AppointmentDTO[]> {
    const conditions = [
        "a.start_at >= ?",
        "a.status IN ('booked', 'in_progress')",
    ];
    const queryParams: unknown[] = [params.fromDateTime];

    if (params.staffId !== undefined) {
        conditions.push("a.staff_id = ?");
        queryParams.push(params.staffId);
    }

    queryParams.push(params.limit ?? 8);

    const [rows] = await pool.query<AppointmentRow[]>(
        `${APPOINTMENT_SELECT}
         WHERE ${conditions.join(" AND ")}
         ORDER BY a.start_at ASC, a.id ASC
         LIMIT ?`,
        queryParams,
    );

    return hydrateAppointments(rows);
}

export async function findUnpaidAppointmentsInRange(
    startDateTime: string,
    endDateTime: string,
): Promise<AppointmentDTO[]> {
    const [rows] = await pool.query<AppointmentRow[]>(
        `${APPOINTMENT_SELECT}
         WHERE a.start_at >= ?
           AND a.start_at <= ?
           AND a.status IN ('booked', 'in_progress', 'completed')
           AND p.id IS NULL
         ORDER BY a.start_at ASC, a.id ASC`,
        [startDateTime, endDateTime],
    );
    return hydrateAppointments(rows);
}
