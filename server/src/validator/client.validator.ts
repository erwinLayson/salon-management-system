import { z } from "zod";
import { DATE_REGEX } from "../helper/dateTime.ts";

const nullableEmailSchema = z
    .union([z.email("Please enter a valid email address."), z.literal("")])
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

const nullableDateSchema = z
    .union([
        z.string().regex(DATE_REGEX, "Birthday must be YYYY-MM-DD."),
        z.literal(""),
    ])
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

const nullableNotesSchema = z
    .string()
    .trim()
    .max(5000, "Notes are too long.")
    .nullish()
    .transform((v) => (v === "" || v === undefined ? null : v));

export const clientSearchQuerySchema = z.object({
    q: z.string().trim().max(100).optional().default(""),
});

export const createClientSchema = z.object({
    name: z.string().trim().min(1, "Client name is required.").max(150),
    phone: z
        .string()
        .trim()
        .min(3, "Please enter a valid phone number.")
        .max(30),
    email: nullableEmailSchema,
    birthday: nullableDateSchema,
    notes: nullableNotesSchema,
});

export const updateClientSchema = z.object({
    name: z.string().trim().min(1, "Client name is required.").max(150).optional(),
    phone: z
        .string()
        .trim()
        .min(3, "Please enter a valid phone number.")
        .max(30)
        .optional(),
    email: nullableEmailSchema.optional(),
    birthday: nullableDateSchema.optional(),
    notes: nullableNotesSchema.optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
