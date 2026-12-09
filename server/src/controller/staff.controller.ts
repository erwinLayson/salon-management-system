import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    createStaffMember,
    listStaff,
    listStaffAppointments,
    setStaffSchedule,
    setStaffServices,
    updateStaffMember,
} from "../service/staff.service.ts";
import type { IdParam } from "../validator/common.validator.ts";
import type {
    CreateStaffInput,
    UpdateStaffInput,
    UpdateStaffScheduleInput,
    UpdateStaffServicesInput,
} from "../validator/staff.validator.ts";

export async function getStaff(req: Request, res: Response): Promise<void> {
    const query = res.locals["query"] as { includeInactive: boolean };
    const members = await listStaff(req.user!, query.includeInactive);
    sendSuccess(res, { staff: members });
}

export async function postStaff(req: Request, res: Response): Promise<void> {
    const body = req.body as CreateStaffInput;
    const member = await createStaffMember(body);
    sendSuccess(res, { staffMember: member }, 201, "Staff profile created.");
}

export async function patchStaff(req: Request, res: Response): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateStaffInput;
    const member = await updateStaffMember(id, body);
    sendSuccess(res, { staffMember: member }, 200, "Staff profile updated.");
}

export async function putStaffSchedule(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateStaffScheduleInput;
    const member = await setStaffSchedule(id, body);
    sendSuccess(res, { staffMember: member }, 200, "Working schedule saved.");
}

export async function putStaffServices(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateStaffServicesInput;
    const member = await setStaffServices(id, body);
    sendSuccess(res, { staffMember: member }, 200, "Staff services updated.");
}

export async function getStaffAppointments(
    _req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const data = await listStaffAppointments(id);
    sendSuccess(res, data);
}
