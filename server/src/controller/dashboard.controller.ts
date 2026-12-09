import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    getAdminDashboard,
    getStaffDashboard,
} from "../service/dashboard.service.ts";
import type {
    AdminDashboardQuery,
    StaffDashboardQuery,
} from "../validator/dashboard.validator.ts";

export async function getAdminOverview(
    _req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as AdminDashboardQuery;
    const overview = await getAdminDashboard(query.period, query.date);
    sendSuccess(res, overview);
}

export async function getStaffOverview(
    req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as StaffDashboardQuery;
    const overview = await getStaffDashboard(req.user!, query.date);
    sendSuccess(res, overview);
}
