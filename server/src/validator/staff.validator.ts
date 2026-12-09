import { z } from "zod";
import { ROLES } from "../constant/index.ts";
import { TIME_REGEX } from "../helper/dateTime.ts";

const nullableEmailSchema = z
    .union([z.email("Please enter a valid email address."), z.literal("")])
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

const nullablePhoneSchema = z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

const colorHexSchema = z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a 6-digit hex code like #3B82F6.");

export const scheduleDayInputSchema = z
    .object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(TIME_REGEX, "Start time must be HH:mm."),
        endTime: z.string().regex(TIME_REGEX, "End time must be HH:mm."),
        isWorking: z.boolean(),
    })
    .refine(
        (day) => !day.isWorking || day.startTime < day.endTime,
        "End time must be later than start time on working days.",
    );

export const createStaffSchema = z
    .object({
        name: z.string().trim().min(1, "Name is required.").max(120),
        phone: nullablePhoneSchema,
        email: nullableEmailSchema,
        password: z
            .string()
            .min(6, "Password must be at least 6 characters.")
            .max(100),
        role: z.enum([ROLES.OWNER, ROLES.STAFF]).default(ROLES.STAFF),
        colorHex: colorHexSchema.default("#3B82F6"),
        serviceIds: z.array(z.number().int().positive()).default([]),
        schedules: z.array(scheduleDayInputSchema).max(7).optional(),
    })
    .refine(
        (data) => Boolean(data.email || data.phone),
        "Provide at least an email address or phone number for sign-in.",
    );

export const updateStaffSchema = z.object({
    name: z.string().trim().min(1, "Name is required.").max(120).optional(),
    phone: nullablePhoneSchema.optional(),
    email: nullableEmailSchema.optional(),
    password: z
        .string()
        .min(6, "Password must be at least 6 characters.")
        .max(100)
        .optional(),
    role: z.enum([ROLES.OWNER, ROLES.STAFF]).optional(),
    colorHex: colorHexSchema.optional(),
    isActive: z.boolean().optional(),
});

export const updateStaffScheduleSchema = z.object({
    schedules: z
        .array(scheduleDayInputSchema)
        .min(1, "Provide at least one schedule day.")
        .max(7),
});

export const updateStaffServicesSchema = z.object({
    serviceIds: z.array(z.number().int().positive()),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type UpdateStaffScheduleInput = z.infer<typeof updateStaffScheduleSchema>;
export type UpdateStaffServicesInput = z.infer<typeof updateStaffServicesSchema>;
