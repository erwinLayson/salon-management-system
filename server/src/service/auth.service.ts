import { ROLES } from "../constant/index.ts";
import { forbidden, unauthorized } from "../helper/appError.ts";
import { signAuthToken } from "../helper/jwt.ts";
import { verifyPassword } from "../helper/password.ts";
import {
    findStaffSchedules,
    findUserBasicById,
    findUserByIdentifier,
    type StaffScheduleDTO,
} from "../model/user.model.ts";
import type { AuthUser } from "../types/index.ts";
import type { LoginInput } from "../validator/auth.validator.ts";

export interface LoginResult {
    token: string;
    user: AuthUser;
    schedules: StaffScheduleDTO[];
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
    const userRow = await findUserByIdentifier(input.identifier);
    if (!userRow) {
        throw unauthorized("Incorrect email/phone or password.");
    }
    if (userRow.is_active !== 1) {
        throw forbidden("This account is deactivated. Contact the salon owner.");
    }

    const passwordMatches = await verifyPassword(
        input.password,
        userRow.password_hash,
    );
    if (!passwordMatches) {
        throw unauthorized("Incorrect email/phone or password.");
    }

    const user: AuthUser = {
        id: userRow.id,
        name: userRow.name,
        phone: userRow.phone,
        email: userRow.email,
        role: userRow.role,
        colorHex: userRow.color_hex,
        isActive: userRow.is_active === 1,
    };

    const schedules =
        user.role === ROLES.STAFF ? await findStaffSchedules(user.id) : [];

    const token = signAuthToken(user.id, user.role);
    return { token, user, schedules };
}

export async function getCurrentUserProfile(userId: number): Promise<{
    user: AuthUser;
    schedules: StaffScheduleDTO[];
}> {
    const row = await findUserBasicById(userId);
    if (!row || row.is_active !== 1) {
        throw unauthorized("Session is invalid. Please sign in again.");
    }

    const schedules = await findStaffSchedules(row.id);
    return {
        user: {
            id: row.id,
            name: row.name,
            phone: row.phone,
            email: row.email,
            role: row.role,
            colorHex: row.color_hex,
            isActive: row.is_active === 1,
        },
        schedules,
    };
}
