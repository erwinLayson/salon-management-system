import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";

type DbConn = Pool | PoolConnection;

export interface ServiceCategoryDTO {
    id: number;
    name: string;
    sortOrder: number;
    isActive: boolean;
}

export interface ServiceDTO {
    id: number;
    categoryId: number;
    categoryName: string;
    name: string;
    price: number;
    durationMinutes: number;
    isActive: boolean;
}

interface CategoryRow extends RowDataPacket {
    id: number;
    name: string;
    sort_order: number;
    is_active: number;
}

interface ServiceRow extends RowDataPacket {
    id: number;
    category_id: number;
    category_name: string;
    name: string;
    price: string;
    duration_minutes: number;
    is_active: number;
}

function mapCategory(row: CategoryRow): ServiceCategoryDTO {
    return {
        id: row.id,
        name: row.name,
        sortOrder: row.sort_order,
        isActive: row.is_active === 1,
    };
}

function mapService(row: ServiceRow): ServiceDTO {
    return {
        id: row.id,
        categoryId: row.category_id,
        categoryName: row.category_name,
        name: row.name,
        price: Number(row.price),
        durationMinutes: row.duration_minutes,
        isActive: row.is_active === 1,
    };
}

export async function findCategories(
    includeInactive: boolean,
): Promise<ServiceCategoryDTO[]> {
    const whereClause = includeInactive ? "" : "WHERE is_active = 1";
    const [rows] = await pool.query<CategoryRow[]>(
        `SELECT id, name, sort_order, is_active
         FROM service_categories
         ${whereClause}
         ORDER BY sort_order ASC, name ASC`,
    );
    return rows.map(mapCategory);
}

export async function findCategoryById(id: number): Promise<ServiceCategoryDTO | null> {
    const [rows] = await pool.query<CategoryRow[]>(
        `SELECT id, name, sort_order, is_active
         FROM service_categories
         WHERE id = ?
         LIMIT 1`,
        [id],
    );
    return rows[0] ? mapCategory(rows[0]) : null;
}

export async function insertCategory(input: {
    name: string;
    sortOrder: number;
}): Promise<number> {
    const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO service_categories (name, sort_order)
         VALUES (?, ?)`,
        [input.name, input.sortOrder],
    );
    return result.insertId;
}

export async function updateCategoryById(
    id: number,
    fields: { name?: string; sortOrder?: number; isActive?: boolean },
): Promise<void> {
    const updates: string[] = [];
    const params: unknown[] = [];

    if (fields.name !== undefined) {
        updates.push("name = ?");
        params.push(fields.name);
    }
    if (fields.sortOrder !== undefined) {
        updates.push("sort_order = ?");
        params.push(fields.sortOrder);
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
        `UPDATE service_categories SET ${updates.join(", ")} WHERE id = ?`,
        params,
    );
}

export async function findServices(filters: {
    categoryId?: number;
    includeInactive: boolean;
}): Promise<ServiceDTO[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includeInactive) {
        conditions.push("s.is_active = 1");
    }
    if (filters.categoryId !== undefined) {
        conditions.push("s.category_id = ?");
        params.push(filters.categoryId);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await pool.query<ServiceRow[]>(
        `SELECT s.id, s.category_id, c.name AS category_name, s.name, s.price, s.duration_minutes, s.is_active
         FROM services s
         INNER JOIN service_categories c ON c.id = s.category_id
         ${whereClause}
         ORDER BY c.sort_order ASC, c.name ASC, s.name ASC`,
        params,
    );
    return rows.map(mapService);
}

export async function findServiceById(id: number): Promise<ServiceDTO | null> {
    const [rows] = await pool.query<ServiceRow[]>(
        `SELECT s.id, s.category_id, c.name AS category_name, s.name, s.price, s.duration_minutes, s.is_active
         FROM services s
         INNER JOIN service_categories c ON c.id = s.category_id
         WHERE s.id = ?
         LIMIT 1`,
        [id],
    );
    return rows[0] ? mapService(rows[0]) : null;
}

export async function findServicesByIds(
    ids: number[],
    conn: DbConn = pool,
): Promise<ServiceDTO[]> {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) {
        return [];
    }

    const [rows] = await conn.query<ServiceRow[]>(
        `SELECT s.id, s.category_id, c.name AS category_name, s.name, s.price, s.duration_minutes, s.is_active
         FROM services s
         INNER JOIN service_categories c ON c.id = s.category_id
         WHERE s.id IN (?)`,
        [uniqueIds],
    );
    return rows.map(mapService);
}

export async function insertService(input: {
    categoryId: number;
    name: string;
    price: number;
    durationMinutes: number;
}): Promise<number> {
    const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO services (category_id, name, price, duration_minutes)
         VALUES (?, ?, ?, ?)`,
        [input.categoryId, input.name, input.price, input.durationMinutes],
    );
    return result.insertId;
}

export async function updateServiceById(
    id: number,
    fields: {
        categoryId?: number;
        name?: string;
        price?: number;
        durationMinutes?: number;
        isActive?: boolean;
    },
): Promise<void> {
    const updates: string[] = [];
    const params: unknown[] = [];

    if (fields.categoryId !== undefined) {
        updates.push("category_id = ?");
        params.push(fields.categoryId);
    }
    if (fields.name !== undefined) {
        updates.push("name = ?");
        params.push(fields.name);
    }
    if (fields.price !== undefined) {
        updates.push("price = ?");
        params.push(fields.price);
    }
    if (fields.durationMinutes !== undefined) {
        updates.push("duration_minutes = ?");
        params.push(fields.durationMinutes);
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
        `UPDATE services SET ${updates.join(", ")} WHERE id = ?`,
        params,
    );
}
