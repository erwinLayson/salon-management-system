import type { NextFunction, Request, Response } from "express";
import type { RowDataPacket } from "mysql2/promise";
import { env, pool } from "../config/database.ts";
import { unauthorized } from "../helper/appError.ts";
import { verifyAuthToken } from "../helper/jwt.ts";
import type { UserRole } from "../types/index.ts";

interface UserAuthRow extends RowDataPacket {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    role: UserRole;
    color_hex: string;
    is_active: number;
}

function extractToken(req: Request): string | null {
    const cookieToken: unknown = req.cookies?.[env.COOKIE_NAME];
    if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
        return cookieToken;
    }

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const bearerToken = authHeader.slice(7).trim();
        if (bearerToken.length > 0) {
            return bearerToken;
        }
    }

    return null;
}

export async function requireAuth(
    req: Request,
    _res: Response,
    next: NextFunction,
): Promise<void> {
    const token = extractToken(req);
    if (!token) {
        throw unauthorized("Please sign in to continue.");
    }

    let payload;
    try {
        payload = verifyAuthToken(token);
    } catch {
        throw unauthorized("Your session has expired. Please sign in again.");
    }

    const [rows] = await pool.query<UserAuthRow[]>(
        `SELECT id, name, phone, email, role, color_hex, is_active
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [payload.sub],
    );

    const user = rows[0];
    if (!user || user.is_active !== 1) {
        throw unauthorized("Account is inactive or unavailable.");
    }

    req.user = {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        colorHex: user.color_hex,
        isActive: user.is_active === 1,
    };

    next();
}
