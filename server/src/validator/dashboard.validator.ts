import { z } from "zod";
import { DATE_REGEX } from "../helper/dateTime.ts";

export const adminDashboardQuerySchema = z.object({
    period: z.enum(["daily", "weekly", "monthly"]).default("daily"),
    date: z
        .string()
        .regex(DATE_REGEX, "Date must be YYYY-MM-DD.")
        .optional(),
});

export const staffDashboardQuerySchema = z.object({
    date: z
        .string()
        .regex(DATE_REGEX, "Date must be YYYY-MM-DD.")
        .optional(),
});

export type AdminDashboardQuery = z.infer<typeof adminDashboardQuerySchema>;
export type StaffDashboardQuery = z.infer<typeof staffDashboardQuerySchema>;
