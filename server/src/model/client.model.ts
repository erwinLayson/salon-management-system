import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import type { AppointmentStatus, PaymentMethod } from "../types/index.ts";

type DbConn = Pool | PoolConnection;

export interface ClientDTO {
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

export interface ClientVisitDTO {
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
    payment: {
        id: number;
        amount: number;
        method: PaymentMethod;
        receiptNumber: string;
        paidAt: string;
    } | null;
}

interface ClientRow extends RowDataPacket {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    birthday: string | null;
    notes: string | null;
    visit_count: number;
    last_visit_at: string | null;
    created_at: string;
}

interface VisitRow extends RowDataPacket {
    appointment_id: number;
    start_at: string;
    end_at: string;
    status: AppointmentStatus;
    is_walk_in: number;
    staff_id: number;
    staff_name: string;
    notes: string | null;
    payment_id: number | null;
    payment_amount: string | null;
    payment_method: PaymentMethod | null;
    receipt_number: string | null;
    paid_at: string | null;
}

interface VisitServiceRow extends RowDataPacket {
    appointment_id: number;
    service_id: number;
    service_name_snapshot: string;
    price_snapshot: string;
    duration_minutes_snapshot: number;
}

function mapClient(row: ClientRow): ClientDTO {
    return {
        id: row.id,
        name: row.name,
        phone: row.phone,
        email: row.email,
        birthday: row.birthday,
        notes: row.notes,
        visitCount: Number(row.visit_count ?? 0),
        lastVisitAt: row.last_visit_at,
        createdAt: row.created_at,
    };
}

export async function searchClients(
    queryText: string,
    scopedStaffId?: number,
): Promise<ClientDTO[]> {
    const trimmed = queryText.trim();
    const hasFilter = trimmed.length > 0;
    const likePattern = `%${trimmed}%`;

    const conditions: string[] = [];
    const params: unknown[] = [];

    const joinCondition =
        scopedStaffId !== undefined
            ? "LEFT JOIN appointments a ON a.client_id = c.id AND a.staff_id = ?"
            : "LEFT JOIN appointments a ON a.client_id = c.id";
    if (scopedStaffId !== undefined) {
        params.push(scopedStaffId);
        conditions.push(
            "EXISTS (SELECT 1 FROM appointments sa WHERE sa.client_id = c.id AND sa.staff_id = ?)",
        );
        params.push(scopedStaffId);
    }

    if (hasFilter) {
        conditions.push("(c.name LIKE ? OR c.phone LIKE ?)");
        params.push(likePattern, likePattern);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.query<ClientRow[]>(
        `SELECT
            c.id,
            c.name,
            c.phone,
            c.email,
            c.birthday,
            c.notes,
            c.created_at,
            COUNT(CASE WHEN a.status != 'cancelled' THEN a.id END) AS visit_count,
            MAX(CASE WHEN a.status != 'cancelled' THEN a.start_at END) AS last_visit_at
         FROM clients c
         ${joinCondition}
         ${whereClause}
         GROUP BY c.id
         ORDER BY c.name ASC
         LIMIT 100`,
        params,
    );

    return rows.map(mapClient);
}

export async function findClientById(
    id: number,
    conn: DbConn = pool,
    scopedStaffId?: number,
): Promise<ClientDTO | null> {
    const joinCondition =
        scopedStaffId !== undefined
            ? "LEFT JOIN appointments a ON a.client_id = c.id AND a.staff_id = ?"
            : "LEFT JOIN appointments a ON a.client_id = c.id";
    const params: unknown[] =
        scopedStaffId !== undefined ? [scopedStaffId, id] : [id];

    const [rows] = await conn.query<ClientRow[]>(
        `SELECT
            c.id,
            c.name,
            c.phone,
            c.email,
            c.birthday,
            c.notes,
            c.created_at,
            COUNT(CASE WHEN a.status != 'cancelled' THEN a.id END) AS visit_count,
            MAX(CASE WHEN a.status != 'cancelled' THEN a.start_at END) AS last_visit_at
         FROM clients c
         ${joinCondition}
         WHERE c.id = ?
         GROUP BY c.id
         LIMIT 1`,
        params,
    );
    return rows[0] ? mapClient(rows[0]) : null;
}

export async function staffHasClientAppointment(
    clientId: number,
    staffId: number,
    conn: DbConn = pool,
): Promise<boolean> {
    const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT 1 AS ok
         FROM appointments
         WHERE client_id = ? AND staff_id = ?
         LIMIT 1`,
        [clientId, staffId],
    );
    return rows.length > 0;
}

export async function findClientIdByPhone(
    phone: string,
    conn: DbConn = pool,
): Promise<number | null> {
    const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM clients WHERE phone = ? LIMIT 1`,
        [phone],
    );
    const id = rows[0]?.["id"];
    return typeof id === "number" ? id : null;
}

export async function insertClient(
    input: {
        name: string;
        phone: string;
        email?: string | null;
        birthday?: string | null;
        notes?: string | null;
    },
    conn: DbConn = pool,
): Promise<number> {
    const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO clients (name, phone, email, birthday, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [
            input.name,
            input.phone,
            input.email ?? null,
            input.birthday ?? null,
            input.notes ?? null,
        ],
    );
    return result.insertId;
}

export async function updateClientById(
    id: number,
    fields: {
        name?: string;
        phone?: string;
        email?: string | null;
        birthday?: string | null;
        notes?: string | null;
    },
): Promise<void> {
    const updates: string[] = [];
    const params: unknown[] = [];

    if (fields.name !== undefined) {
        updates.push("name = ?");
        params.push(fields.name);
    }
    if (fields.phone !== undefined) {
        updates.push("phone = ?");
        params.push(fields.phone);
    }
    if (fields.email !== undefined) {
        updates.push("email = ?");
        params.push(fields.email);
    }
    if (fields.birthday !== undefined) {
        updates.push("birthday = ?");
        params.push(fields.birthday);
    }
    if (fields.notes !== undefined) {
        updates.push("notes = ?");
        params.push(fields.notes);
    }

    if (updates.length === 0) {
        return;
    }

    params.push(id);
    await pool.query(
        `UPDATE clients SET ${updates.join(", ")} WHERE id = ?`,
        params,
    );
}

export async function findClientVisitHistory(
    clientId: number,
    scopedStaffId?: number,
): Promise<ClientVisitDTO[]> {
    const staffClause = scopedStaffId !== undefined ? "AND a.staff_id = ?" : "";
    const params: unknown[] =
        scopedStaffId !== undefined ? [clientId, scopedStaffId] : [clientId];

    const [visitRows] = await pool.query<VisitRow[]>(
        `SELECT
            a.id AS appointment_id,
            a.start_at,
            a.end_at,
            a.status,
            a.is_walk_in,
            a.staff_id,
            u.name AS staff_name,
            a.notes,
            p.id AS payment_id,
            p.amount AS payment_amount,
            p.method AS payment_method,
            p.receipt_number,
            p.paid_at
         FROM appointments a
         INNER JOIN users u ON u.id = a.staff_id
         LEFT JOIN payments p ON p.appointment_id = a.id
         WHERE a.client_id = ?
           ${staffClause}
         ORDER BY a.start_at DESC`,
        params,
    );

    if (visitRows.length === 0) {
        return [];
    }

    const appointmentIds = visitRows.map((v) => v.appointment_id);
    const [serviceRows] = await pool.query<VisitServiceRow[]>(
        `SELECT appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot
         FROM appointment_services
         WHERE appointment_id IN (?)
         ORDER BY id ASC`,
        [appointmentIds],
    );

    const servicesByAppointment = new Map<
        number,
        ClientVisitDTO["services"]
    >();
    for (const row of serviceRows) {
        const list = servicesByAppointment.get(row.appointment_id) ?? [];
        list.push({
            serviceId: row.service_id,
            name: row.service_name_snapshot,
            price: Number(row.price_snapshot),
            durationMinutes: row.duration_minutes_snapshot,
        });
        servicesByAppointment.set(row.appointment_id, list);
    }

    return visitRows.map((row) => ({
        appointmentId: row.appointment_id,
        startAt: row.start_at,
        endAt: row.end_at,
        status: row.status,
        isWalkIn: row.is_walk_in === 1,
        staffId: row.staff_id,
        staffName: row.staff_name,
        notes: row.notes,
        services: servicesByAppointment.get(row.appointment_id) ?? [],
        payment:
            row.payment_id !== null &&
            row.payment_amount !== null &&
            row.payment_method !== null &&
            row.receipt_number !== null &&
            row.paid_at !== null
                ? {
                      id: row.payment_id,
                      amount: Number(row.payment_amount),
                      method: row.payment_method,
                      receiptNumber: row.receipt_number,
                      paidAt: row.paid_at,
                  }
                : null,
    }));
}
