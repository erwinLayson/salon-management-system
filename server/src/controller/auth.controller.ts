import type { Request, Response } from "express";
import { env } from "../config/database.ts";
import { unauthorized } from "../helper/appError.ts";
import { sendSuccess } from "../helper/response.ts";
import { getCurrentUserProfile, loginUser } from "../service/auth.service.ts";
import type { LoginInput } from "../validator/auth.validator.ts";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function login(req: Request, res: Response): Promise<void> {
    const body = req.body as LoginInput;
    const result = await loginUser(body);

    res.cookie(env.COOKIE_NAME, result.token, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.NODE_ENV === "production",
        maxAge: SEVEN_DAYS_MS,
        path: "/",
    });

    sendSuccess(res, {
        user: result.user,
        schedules: result.schedules,
    });
}

export function logout(_req: Request, res: Response): void {
    res.clearCookie(env.COOKIE_NAME, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.NODE_ENV === "production",
        path: "/",
    });

    sendSuccess(res, { loggedOut: true });
}

export async function me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
        throw unauthorized();
    }
    const profile = await getCurrentUserProfile(req.user.id);
    sendSuccess(res, profile);
}
