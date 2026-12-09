import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    changeAppointmentStatus,
    createAppointment,
    getAppointmentDetails,
    listCalendarAppointments,
    updateAppointment,
} from "../service/appointment.service.ts";
import type {
    CreateAppointmentInput,
    ListAppointmentsQuery,
    UpdateAppointmentInput,
    UpdateAppointmentStatusInput,
} from "../validator/appointment.validator.ts";
import type { IdParam } from "../validator/common.validator.ts";

export async function getAppointments(
    req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as ListAppointmentsQuery;
    const data = await listCalendarAppointments(req.user!, query);
    sendSuccess(res, data);
}

export async function getAppointmentById(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const appointment = await getAppointmentDetails(req.user!, id);
    sendSuccess(res, { appointment });
}

export async function postAppointment(
    req: Request,
    res: Response,
): Promise<void> {
    const body = req.body as CreateAppointmentInput;
    const { appointment, deduplicated } = await createAppointment(
        req.user!,
        body,
    );
    sendSuccess(
        res,
        { appointment, deduplicated },
        deduplicated ? 200 : 201,
        appointment.isWalkIn ? "Walk-in added." : "Appointment booked.",
    );
}

export async function patchAppointment(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateAppointmentInput;
    const appointment = await updateAppointment(req.user!, id, body);
    sendSuccess(res, { appointment }, 200, "Appointment updated.");
}

export async function patchAppointmentStatus(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateAppointmentStatusInput;
    const appointment = await changeAppointmentStatus(
        req.user!,
        id,
        body.status,
    );
    sendSuccess(res, { appointment }, 200, "Appointment status updated.");
}
