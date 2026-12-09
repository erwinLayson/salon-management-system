import type { PoolConnection } from "mysql2/promise";
import { withTransaction } from "../config/database.ts";
import { APPOINTMENT_STATUSES, ROLES } from "../constant/index.ts";
import {
    badRequest,
    conflict,
    forbidden,
    notFound,
} from "../helper/appError.ts";
import {
    addMinutesToDateTime,
    extractTimePart,
    formatLocalDate,
    formatTime12h,
    getDayOfWeek,
    getWeekDateRange,
    normalizeDateTime,
} from "../helper/dateTime.ts";
import {
    findAppointmentByClientRequestId,
    findAppointmentById,
    findAppointmentsInRange,
    findOverlappingBookedAppointment,
    insertAppointment,
    replaceAppointmentServices,
    updateAppointmentRow,
    updateAppointmentStatusRow,
    type AppointmentDTO,
} from "../model/appointment.model.ts";
import { findClientById, insertClient } from "../model/client.model.ts";
import { findServicesByIds } from "../model/service.model.ts";
import {
    findStaffScheduleForDay,
    findStaffSchedules,
    findUserBasicById,
} from "../model/user.model.ts";
import type { AppointmentStatus, AuthUser } from "../types/index.ts";
import type {
    CreateAppointmentInput,
    ListAppointmentsQuery,
    UpdateAppointmentInput,
} from "../validator/appointment.validator.ts";

const DAY_NAMES = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;

async function ensureValidSlotAndServices(
    conn: PoolConnection,
    params: {
        actor: AuthUser;
        staffId: number;
        startAt: string;
        serviceIds: number[];
        allowOutsideSchedule: boolean;
        excludeAppointmentId?: number;
        requireActiveServices: boolean;
    },
): Promise<{
    normalizedStartAt: string;
    endAt: string;
    snapshots: Array<{
        serviceId: number;
        name: string;
        price: number;
        durationMinutes: number;
    }>;
}> {
    const stylist = await findUserBasicById(params.staffId, conn);
    if (!stylist || stylist.is_active !== 1) {
        throw badRequest("Selected stylist is not available.");
    }

    const foundServices = await findServicesByIds(params.serviceIds, conn);
    const serviceById = new Map(foundServices.map((s) => [s.id, s]));

    const snapshots: Array<{
        serviceId: number;
        name: string;
        price: number;
        durationMinutes: number;
    }> = [];

    for (const sid of params.serviceIds) {
        const svc = serviceById.get(sid);
        if (!svc) {
            throw badRequest("One or more selected services do not exist.");
        }
        if (params.requireActiveServices && !svc.isActive) {
            throw badRequest(`Service "${svc.name}" is inactive.`);
        }
        snapshots.push({
            serviceId: svc.id,
            name: svc.name,
            price: svc.price,
            durationMinutes: svc.durationMinutes,
        });
    }

    const totalDuration = snapshots.reduce(
        (sum, s) => sum + s.durationMinutes,
        0,
    );
    const normalizedStartAt = normalizeDateTime(params.startAt);
    const endAt = addMinutesToDateTime(normalizedStartAt, totalDuration);

    const overlapInput: Parameters<typeof findOverlappingBookedAppointment>[1] = {
        staffId: params.staffId,
        startAt: normalizedStartAt,
        endAt,
    };
    if (params.excludeAppointmentId !== undefined) {
        overlapInput.excludeAppointmentId = params.excludeAppointmentId;
    }

    const overlap = await findOverlappingBookedAppointment(conn, overlapInput);
    if (overlap) {
        throw conflict(
            `${overlap.staff_name} already has a booking from ${formatTime12h(overlap.start_at)} to ${formatTime12h(overlap.end_at)}.`,
            "DOUBLE_BOOKING",
            {
                conflictingAppointmentId: overlap.id,
                startAt: overlap.start_at,
                endAt: overlap.end_at,
            },
        );
    }

    const allSchedules = await findStaffSchedules(params.staffId);
    if (allSchedules.length > 0 && !params.allowOutsideSchedule) {
        const dayOfWeek = getDayOfWeek(normalizedStartAt);
        const daySchedule = await findStaffScheduleForDay(
            params.staffId,
            dayOfWeek,
            conn,
        );
        const startTime = extractTimePart(normalizedStartAt);
        const endTime = extractTimePart(endAt);
        const crossesMidnight =
            normalizedStartAt.slice(0, 10) !== endAt.slice(0, 10);

        const outsideHours =
            !daySchedule ||
            !daySchedule.isWorking ||
            crossesMidnight ||
            startTime < daySchedule.startTime ||
            endTime > daySchedule.endTime;

        if (outsideHours) {
            const dayName = DAY_NAMES[dayOfWeek] ?? "this day";
            const reason =
                !daySchedule || !daySchedule.isWorking
                    ? `${stylist.name} is off on ${dayName}.`
                    : `${stylist.name} works ${daySchedule.startTime.slice(0, 5)}–${daySchedule.endTime.slice(0, 5)} on ${dayName}.`;

            throw conflict(reason, "OUTSIDE_SCHEDULE", {
                canOverride: params.actor.role === ROLES.OWNER,
            });
        }
    }

    return { normalizedStartAt, endAt, snapshots };
}

export async function listCalendarAppointments(
    actor: AuthUser,
    query: ListAppointmentsQuery,
): Promise<{
    view: "day" | "week";
    anchorDate: string;
    startDate: string;
    endDate: string;
    appointments: AppointmentDTO[];
}> {
    const anchorDate = query.date ?? formatLocalDate(new Date());
    const range =
        query.view === "week"
            ? getWeekDateRange(anchorDate)
            : { startDate: anchorDate, endDate: anchorDate };

    const scopedStaffId =
        actor.role === ROLES.STAFF ? actor.id : query.staffId;

    const findParams: Parameters<typeof findAppointmentsInRange>[0] = {
        startDateTime: `${range.startDate} 00:00:00`,
        endDateTime: `${range.endDate} 23:59:59`,
    };
    if (scopedStaffId !== undefined) {
        findParams.staffId = scopedStaffId;
    }

    const appointments = await findAppointmentsInRange(findParams);

    return {
        view: query.view,
        anchorDate,
        startDate: range.startDate,
        endDate: range.endDate,
        appointments,
    };
}

export async function getAppointmentDetails(
    actor: AuthUser,
    appointmentId: number,
): Promise<AppointmentDTO> {
    const appointment = await findAppointmentById(appointmentId);
    if (!appointment) {
        throw notFound("Appointment not found.");
    }
    if (actor.role === ROLES.STAFF && appointment.staffId !== actor.id) {
        throw forbidden("You can only view your own appointments.");
    }
    return appointment;
}

export async function createAppointment(
    actor: AuthUser,
    input: CreateAppointmentInput,
): Promise<{ appointment: AppointmentDTO; deduplicated: boolean }> {
    if (actor.role === ROLES.STAFF && input.staffId !== actor.id) {
        throw forbidden("Staff members can only create bookings for themselves.");
    }

    if (input.clientRequestId) {
        const existing = await findAppointmentByClientRequestId(
            input.clientRequestId,
        );
        if (existing) {
            return { appointment: existing, deduplicated: true };
        }
    }

    const allowOverride =
        input.allowOutsideSchedule && actor.role === ROLES.OWNER;

    const appointmentId = await withTransaction(async (conn) => {
        if (input.clientRequestId) {
            const existingTx = await findAppointmentByClientRequestId(
                input.clientRequestId,
                conn,
            );
            if (existingTx) {
                return existingTx.id;
            }
        }

        let resolvedClientId: number | null = input.clientId ?? null;
        if (input.newClient) {
            resolvedClientId = await insertClient(
                {
                    name: input.newClient.name,
                    phone: input.newClient.phone,
                    notes: input.newClient.notes ?? null,
                },
                conn,
            );
        } else if (resolvedClientId !== null) {
            const client = await findClientById(resolvedClientId, conn);
            if (!client) {
                throw badRequest("Selected client does not exist.");
            }
        }

        const slot = await ensureValidSlotAndServices(conn, {
            actor,
            staffId: input.staffId,
            startAt: input.startAt,
            serviceIds: input.serviceIds,
            allowOutsideSchedule: allowOverride,
            requireActiveServices: true,
        });

        const newId = await insertAppointment(conn, {
            clientId: resolvedClientId,
            staffId: input.staffId,
            startAt: slot.normalizedStartAt,
            endAt: slot.endAt,
            isWalkIn: input.isWalkIn,
            notes: input.notes ?? null,
            clientRequestId: input.clientRequestId ?? null,
            createdBy: actor.id,
        });

        await replaceAppointmentServices(conn, newId, slot.snapshots);
        return newId;
    });

    const created = await findAppointmentById(appointmentId);
    if (!created) {
        throw notFound("Appointment could not be loaded after creation.");
    }
    return { appointment: created, deduplicated: false };
}

export async function updateAppointment(
    actor: AuthUser,
    appointmentId: number,
    input: UpdateAppointmentInput,
): Promise<AppointmentDTO> {
    const current = await findAppointmentById(appointmentId);
    if (!current) {
        throw notFound("Appointment not found.");
    }
    if (actor.role === ROLES.STAFF && current.staffId !== actor.id) {
        throw forbidden("You can only edit your own appointments.");
    }
    if (
        actor.role === ROLES.STAFF &&
        input.staffId !== undefined &&
        input.staffId !== actor.id
    ) {
        throw forbidden("Staff members cannot reassign bookings to another stylist.");
    }

    const changingScheduleOrServices =
        input.staffId !== undefined ||
        input.startAt !== undefined ||
        input.serviceIds !== undefined;

    if (
        changingScheduleOrServices &&
        current.status !== APPOINTMENT_STATUSES.BOOKED &&
        current.status !== APPOINTMENT_STATUSES.IN_PROGRESS
    ) {
        throw badRequest(
            "Only booked or in-progress appointments can be updated or rescheduled.",
        );
    }

    const allowOverride =
        input.allowOutsideSchedule && actor.role === ROLES.OWNER;

    await withTransaction(async (conn) => {
        if (input.clientId !== undefined && input.clientId !== null) {
            const client = await findClientById(input.clientId, conn);
            if (!client) {
                throw badRequest("Selected client does not exist.");
            }
        }

        const updateFields: Parameters<typeof updateAppointmentRow>[2] = {};
        if (input.clientId !== undefined) updateFields.clientId = input.clientId;
        if (input.notes !== undefined) updateFields.notes = input.notes;

        if (changingScheduleOrServices) {
            const targetStaffId = input.staffId ?? current.staffId;
            const targetStartAt = input.startAt ?? current.startAt;
            const targetServiceIds =
                input.serviceIds ?? current.services.map((s) => s.serviceId);

            const slot = await ensureValidSlotAndServices(conn, {
                actor,
                staffId: targetStaffId,
                startAt: targetStartAt,
                serviceIds: targetServiceIds,
                allowOutsideSchedule: allowOverride,
                excludeAppointmentId: appointmentId,
                requireActiveServices: input.serviceIds !== undefined,
            });

            updateFields.staffId = targetStaffId;
            updateFields.startAt = slot.normalizedStartAt;
            updateFields.endAt = slot.endAt;

            if (input.serviceIds !== undefined) {
                await replaceAppointmentServices(
                    conn,
                    appointmentId,
                    slot.snapshots,
                );
            }
        }

        await updateAppointmentRow(conn, appointmentId, updateFields);
    });

    const updated = await findAppointmentById(appointmentId);
    if (!updated) {
        throw notFound("Updated appointment not found.");
    }
    return updated;
}

export async function changeAppointmentStatus(
    actor: AuthUser,
    appointmentId: number,
    nextStatus: AppointmentStatus,
): Promise<AppointmentDTO> {
    const current = await findAppointmentById(appointmentId);
    if (!current) {
        throw notFound("Appointment not found.");
    }
    if (actor.role === ROLES.STAFF && current.staffId !== actor.id) {
        throw forbidden("You can only update your own appointments.");
    }
    if (
        current.payment !== null &&
        (nextStatus === APPOINTMENT_STATUSES.CANCELLED ||
            nextStatus === APPOINTMENT_STATUSES.NO_SHOW)
    ) {
        throw badRequest(
            "A paid appointment cannot be marked as cancelled or no-show.",
        );
    }

    await updateAppointmentStatusRow(appointmentId, nextStatus);
    const updated = await findAppointmentById(appointmentId);
    if (!updated) {
        throw notFound("Appointment not found.");
    }
    return updated;
}
