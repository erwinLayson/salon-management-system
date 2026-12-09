import { z } from "zod";
import { PAYMENT_METHODS } from "../constant/index.ts";
import { DATE_REGEX } from "../helper/dateTime.ts";

export const recordPaymentSchema = z.object({
    method: z.enum([
        PAYMENT_METHODS.CASH,
        PAYMENT_METHODS.CARD,
        PAYMENT_METHODS.E_WALLET,
    ]),
    amount: z.coerce
        .number()
        .positive("Payment amount must be greater than zero.")
        .max(999999)
        .optional(),
    notes: z
        .string()
        .trim()
        .max(255)
        .nullish()
        .transform((v) => (v === "" || v === undefined ? null : v)),
    clientRequestId: z.uuid("Invalid request ID.").optional(),
});

export const dailySalesQuerySchema = z.object({
    date: z
        .string()
        .regex(DATE_REGEX, "Date must be YYYY-MM-DD.")
        .optional(),
});

export const salesRangeQuerySchema = z.object({
    startDate: z
        .string()
        .regex(DATE_REGEX, "Start date must be YYYY-MM-DD.")
        .optional(),
    endDate: z
        .string()
        .regex(DATE_REGEX, "End date must be YYYY-MM-DD.")
        .optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type DailySalesQuery = z.infer<typeof dailySalesQuerySchema>;
export type SalesRangeQuery = z.infer<typeof salesRangeQuerySchema>;
