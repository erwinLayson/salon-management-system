import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import { normalizeTime } from "../helper/dateTime.ts";
import type { UserRole } from "../types/index.ts";

type DbConn = Pool | PoolConnection;

export interface StaffScheduleDTO {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isWorking: boolean;
}

export interface StaffMemberDTO {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    role: UserRole;
    colorHex: string;
    isActive: boolean;
    schedules: StaffScheduleDTO[];
    serviceIds: number[];
}

export interface UserCredentialRow extends RowDataPacket {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    password_hash: string;
    role: UserRole;
    color_hex: string;
    is_active: number;
}

interface StaffRow extends RowDataPacket {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    role: UserRole;
    color_hex: string;
    is_active: number;
}

interface ScheduleRow extends RowDataPacket {
    staff_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    is_working: number;
}

interface StaffServiceRow extends RowDataPacket {
    staff_id: number;
    service_id: number;
}

export async function findUserByIdentifier(
    identifier: string,
): Promise<UserCredentialRow | null> {
    const [rows] = await pool.query<UserCredentialRow[]>(
        `SELECT id, name, phone, email, password_hash, role, color_hex, is_active
         FROM users
         WHERE email = ? OR phone = ?
         LIMIT 1`,
        [identifier, identifier],
    );
    return rows[0] ?? null;
}

export async function findUserBasicById(
    id: number,
    conn: DbConn = pool,
): Promise<StaffRow | null> {
    const [rows] = await conn.query<StaffRow[]>(
        `SELECT id, name, phone, email, role, color_hex, is_active
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [id],
    );
    return rows[0] ?? null;
}

export async function findAllStaff(
    includeInactive: boolean,
): Promise<StaffMemberDTO[]> {
    const whereClause = includeInactive ? "" : "WHERE is_active = 1";
    const [userRows] = await pool.query<StaffRow[]>(
        `SELECT id, name, phone, email, role, color_hex, is_active
         FROM users
         ${whereClause}
         ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, name ASC`,
    );

    if (userRows.length === 0) {
        return [];
    }

    const userIds = userRows.map((u) => u.id);
    const [scheduleRows] = await pool.query<ScheduleRow[]>(
        `SELECT staff_id, day_of_week, start_time, end_time, is_working
         FROM staff_schedules
         WHERE staff_id IN (?)
         ORDER BY day_of_week ASC`,
        [userIds],
    );

    const [serviceRows] = await pool.query<StaffServiceRow[]>(
        `SELECT staff_id, service_id
         FROM staff_services
         WHERE staff_id IN (?)`,
        [userIds],
    );

    const schedulesByStaff = new Map<number, StaffScheduleDTO[]>();
    for (const row of scheduleRows) {
        const list = schedulesByStaff.get(row.staff_id) ?? [];
        list.push({
            dayOfWeek: row.day_of_week,
            startTime: row.start_time.slice(0, 5),
            endTime: row.end_time.slice(0, 5),
            isWorking: row.is_working === 1,
        });
        schedulesByStaff.set(row.staff_id, list);
    }

    const servicesByStaff = new Map<number, number[]>();
    for (const row of serviceRows) {
        const list = servicesByStaff.get(row.staff_id) ?? [];
        list.push(row.service_id);
        servicesByStaff.set(row.staff_id, list);
    }

    return userRows.map((u) => ({
        id: u.id,
        name: u.name,
        phone: u.phone,
        email: u.email,
        role: u.role,
        colorHex: u.color_hex,
        isActive: u.is_active === 1,
        schedules: schedulesByStaff.get(u.id) ?? [],
        serviceIds: servicesByStaff.get(u.id) ?? [],
    }));
}

export async function findStaffScheduleForDay(
    staffId: number,
    dayOfWeek: number,
    conn: DbConn = pool,
): Promise<StaffScheduleDTO | null> {
    const [rows] = await conn.query<ScheduleRow[]>(
        `SELECT staff_id, day_of_week, start_time, end_time, is_working
         FROM staff_schedules
         WHERE staff_id = ? AND day_of_week = ?
         LIMIT 1`,
        [staffId, dayOfWeek],
    );
    const row = rows[0];
    if (!row) {
        return null;
    }
    return {
        dayOfWeek: row.day_of_week,
        startTime: row.start_time,
        endTime: row.end_time,
        isWorking: row.is_working === 1,
    };
}

export async function findStaffSchedules(staffId: number): Promise<StaffScheduleDTO[]> {
    const [rows] = await pool.query<ScheduleRow[]>(
        `SELECT staff_id, day_of_week, start_time, end_time, is_working
         FROM staff_schedules
         WHERE staff_id = ?
         ORDER BY day_of_week ASC`,
        [staffId],
    );
    return rows.map((row) => ({
        dayOfWeek: row.day_of_week,
        startTime: row.start_time.slice(0, 5),
        endTime: row.end_time.slice(0, 5),
        isWorking: row.is_working === 1,
    }));
}

export async function insertUser(
    conn: DbConn,
    input: {
        name: string;
        phone: string | null;
        email: string | null;
        passwordHash: string;
        role: UserRole;
        colorHex: string;
    },
): Promise<number> {
    const [result] = await conn.query<ResultSetHeader>(
        `INSERT INTO users (name, phone, email, password_hash, role, color_hex)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
            input.name,
            input.phone,
            input.email,
            input.passwordHash,
            input.role,
            input.colorHex,
        ],
    );
    return result.insertId;
}

export async function updateUserById(
    id: number,
    fields: {
        name?: string;
        phone?: string | null;
        email?: string | null;
        passwordHash?: string;
        role?: UserRole;
        colorHex?: string;
        isActive?: boolean;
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
    if (fields.passwordHash !== undefined) {
        updates.push("password_hash = ?");
        params.push(fields.passwordHash);
    }
    if (fields.role !== undefined) {
        updates.push("role = ?");
        params.push(fields.role);
    }
    if (fields.colorHex !== undefined) {
        updates.push("color_hex = ?");
        params.push(fields.colorHex);
    }
    if (fields.isActive !== undefined) {
        updates.push("is_active = ?");
        params.push(fields.isActive ? 1 : 0);
    }

    if (updates.length === 0) {
        return;
    }

    params.push(id);
    await pool.query(
        `UPDATE users SET ${updates.join(", ")} WHERE id = ?`,
        params,
    );
}

export async function upsertStaffSchedules(
    conn: PoolConnection,
    staffId: number,
    schedules: StaffScheduleDTO[],
): Promise<void> {
    for (const day of schedules) {
        await conn.query(
            `INSERT INTO staff_schedules (staff_id, day_of_week, start_time, end_time, is_working)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                start_time = VALUES(start_time),
                end_time = VALUES(end_time),
                is_working = VALUES(is_working)`,
            [
                staffId,
                day.dayOfWeek,
                normalizeTime(day.startTime),
                normalizeTime(day.endTime),
                day.isWorking ? 1 : 0,
            ],
        );
    }
}

export async function replaceStaffServices(
    conn: PoolConnection,
    staffId: number,
    serviceIds: number[],
): Promise<void> {
    await conn.query("DELETE FROM staff_services WHERE staff_id = ?", [staffId]);

    const uniqueIds = [...new Set(serviceIds)];
    if (uniqueIds.length === 0) {
        return;
    }

    const values = uniqueIds.map((serviceId) => [staffId, serviceId]);
    await conn.query(
        "INSERT INTO staff_services (staff_id, service_id) VALUES ?",
        [values],
    );
}
