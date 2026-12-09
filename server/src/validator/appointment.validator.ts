import { z } from "zod";
import { APPOINTMENT_STATUSES } from "../constant/index.ts";
import { DATE_REGEX, DATETIME_REGEX } from "../helper/dateTime.ts";

const inlineClientSchema = z.object({
    name: z.string().trim().min(1, "Client name is required.").max(150),
    phone: z.string().trim().min(3, "Phone number is required.").max(30),
    notes: z.string().trim().max(5000).optional(),
});

export const listAppointmentsQuerySchema = z.object({
    view: z.enum(["day", "week"]).default("day"),
    date: z
        .string()
        .regex(DATE_REGEX, "Date must be YYYY-MM-DD.")
        .optional(),
    staffId: z.coerce.number().int().positive().optional(),
});

export const createAppointmentSchema = z.object({
    clientId: z.number().int().positive().nullable().optional(),
    newClient: inlineClientSchema.optional(),
    staffId: z.coerce.number().int().positive("Please pick a stylist."),
    serviceIds: z
        .array(z.number().int().positive())
        .min(1, "Please select at least one service."),
    startAt: z
        .string()
        .regex(DATETIME_REGEX, "Start date/time must be YYYY-MM-DD HH:mm."),
    isWalkIn: z.boolean().default(false),
    notes: z
        .string()
        .trim()
        .max(2000)
        .nullish()
        .transform((v) => (v === "" || v === undefined ? null : v)),
    allowOutsideSchedule: z.boolean().default(false),
    clientRequestId: z.uuid("Invalid request ID.").optional(),
});

export const updateAppointmentSchema = z.object({
    clientId: z.number().int().positive().nullable().optional(),
    staffId: z.coerce.number().int().positive().optional(),
    serviceIds: z
        .array(z.number().int().positive())
        .min(1, "Please select at least one service.")
        .optional(),
    startAt: z
        .string()
        .regex(DATETIME_REGEX, "Start date/time must be YYYY-MM-DD HH:mm.")
        .optional(),
    notes: z
        .string()
        .trim()
        .max(2000)
        .nullish()
        .transform((v) => (v === "" || v === undefined ? null : v))
        .optional(),
    allowOutsideSchedule: z.boolean().default(false),
});

export const updateAppointmentStatusSchema = z.object({
    status: z.enum([
        APPOINTMENT_STATUSES.BOOKED,
        APPOINTMENT_STATUSES.IN_PROGRESS,
        APPOINTMENT_STATUSES.COMPLETED,
        APPOINTMENT_STATUSES.CANCELLED,
        APPOINTMENT_STATUSES.NO_SHOW,
    ]),
});

export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type UpdateAppointmentStatusInput = z.infer<
    typeof updateAppointmentStatusSchema
>;
