import type { Request, Response } from "express";
import { testDatabaseConnection } from "../config/database.ts";
import { sendSuccess } from "../helper/response.ts";

export async function checkHealth(
    _req: Request,
    res: Response,
): Promise<void> {
    await testDatabaseConnection();
    sendSuccess(res, {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
    });
}
