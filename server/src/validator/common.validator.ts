import { z } from "zod";
import { DATE_REGEX } from "../helper/dateTime.ts";

export const idParamSchema = z.object({
    id: z.coerce.number().int().positive("Invalid record ID."),
});

export const optionalIncludeInactiveQuerySchema = z.object({
    includeInactive: z
        .enum(["true", "false"])
        .optional()
        .transform((val) => val === "true"),
});

export const dateQuerySchema = z.object({
    date: z
        .string()
        .regex(DATE_REGEX, "Date must be in YYYY-MM-DD format.")
        .optional(),
});

export type IdParam = z.infer<typeof idParamSchema>;
