import { z } from "zod";
import { DATE_REGEX, DATETIME_REGEX } from "../helper/dateTime.ts";

const nullableEmailSchema = z
    .union([z.email("Please enter a valid email address."), z.literal("")])
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

const nullableNotesSchema = z
    .string()
    .trim()
    .max(1000, "Notes are too long.")
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

export const availabilityQuerySchema = z.object({
    date: z.string().regex(DATE_REGEX, "Date must be YYYY-MM-DD."),
    serviceIds: z
        .string()
        .min(1, "Please choose at least one service.")
        .transform((val) =>
            val
                .split(",")
                .map((part) => Number(part.trim()))
                .filter((num) => Number.isInteger(num) && num > 0),
        )
        .refine((ids) => ids.length > 0, "Please choose at least one valid service."),
    staffId: z.coerce.number().int().positive().optional(),
});

export const createPublicBookingSchema = z.object({
    name: z.string().trim().min(1, "Please enter your name.").max(150),
    phone: z
        .string()
        .trim()
        .min(3, "Please enter a valid phone number.")
        .max(30),
    email: nullableEmailSchema,
    notes: nullableNotesSchema,
    staffId: z.number().int().positive().nullable().default(null),
    serviceIds: z
        .array(z.number().int().positive())
        .min(1, "Please select at least one service."),
    startAt: z
        .string()
        .regex(DATETIME_REGEX, "Please pick a valid date and time."),
    clientRequestId: z.uuid("Invalid request ID.").optional(),
});

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
export type CreatePublicBookingInput = z.infer<typeof createPublicBookingSchema>;
