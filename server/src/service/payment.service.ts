import { withTransaction } from "../config/database.ts";
import { APPOINTMENT_STATUSES, ROLES } from "../constant/index.ts";
import {
    badRequest,
    conflict,
    forbidden,
    notFound,
} from "../helper/appError.ts";
import { formatLocalDate, formatLocalDateTime } from "../helper/dateTime.ts";
import { generateReceiptNumber } from "../helper/receipt.ts";
import {
    findAppointmentById,
    updateAppointmentStatusRow,
} from "../model/appointment.model.ts";
import {
    findReceiptByAppointmentId,
    findReceiptByClientRequestId,
    findReceiptByPaymentId,
    getDailySalesSummary,
    getSalesRangeSummary,
    insertPayment,
    type DailySalesSummaryDTO,
    type ReceiptDTO,
    type SalesRangeSummaryDTO,
} from "../model/payment.model.ts";
import type { AuthUser } from "../types/index.ts";
import type { RecordPaymentInput } from "../validator/payment.validator.ts";

export async function recordAppointmentPayment(
    actor: AuthUser,
    appointmentId: number,
    input: RecordPaymentInput,
): Promise<{ receipt: ReceiptDTO; deduplicated: boolean }> {
    if (input.clientRequestId) {
        const existingReceipt = await findReceiptByClientRequestId(
            input.clientRequestId,
        );
        if (existingReceipt) {
            return { receipt: existingReceipt, deduplicated: true };
        }
    }

    const paymentId = await withTransaction(async (conn) => {
        if (input.clientRequestId) {
            const existingTx = await findReceiptByClientRequestId(
                input.clientRequestId,
                conn,
            );
            if (existingTx) {
                return existingTx.paymentId;
            }
        }

        const appointment = await findAppointmentById(appointmentId, conn);
        if (!appointment) {
            throw notFound("Appointment not found.");
        }
        if (actor.role === ROLES.STAFF && appointment.staffId !== actor.id) {
            throw forbidden(
                "You can only record payments for your own appointments.",
            );
        }
        if (
            appointment.status === APPOINTMENT_STATUSES.CANCELLED ||
            appointment.status === APPOINTMENT_STATUSES.NO_SHOW
        ) {
            throw badRequest(
                "Cannot record payment for a cancelled or no-show appointment.",
            );
        }

        const existingPayment = await findReceiptByAppointmentId(
            appointmentId,
            conn,
        );
        if (existingPayment) {
            throw conflict(
                `Payment was already recorded on receipt ${existingPayment.receiptNumber}.`,
                "ALREADY_PAID",
            );
        }

        const resolvedAmount = input.amount ?? appointment.totalPrice;
        if (resolvedAmount <= 0) {
            throw badRequest("Payment amount must be greater than zero.");
        }

        const now = new Date();
        const receiptNumber = await generateReceiptNumber(conn, now);
        const newPaymentId = await insertPayment(conn, {
            appointmentId,
            amount: resolvedAmount,
            method: input.method,
            receiptNumber,
            paidAt: formatLocalDateTime(now),
            recordedBy: actor.id,
            notes: input.notes ?? null,
            clientRequestId: input.clientRequestId ?? null,
        });

        await updateAppointmentStatusRow(
            appointmentId,
            APPOINTMENT_STATUSES.COMPLETED,
            conn,
        );

        return newPaymentId;
    });

    const receipt = await findReceiptByPaymentId(paymentId);
    if (!receipt) {
        throw notFound("Receipt could not be loaded after checkout.");
    }
    return { receipt, deduplicated: false };
}

export async function fetchDailySalesSummary(
    dateStr?: string,
): Promise<DailySalesSummaryDTO> {
    const targetDate = dateStr ?? formatLocalDate(new Date());
    return getDailySalesSummary(targetDate);
}

export async function fetchSalesRangeSummary(
    startDate?: string,
    endDate?: string,
): Promise<SalesRangeSummaryDTO> {
    const today = formatLocalDate(new Date());
    const resolvedStart = startDate ?? today;
    const resolvedEnd = endDate ?? resolvedStart;
    if (resolvedStart > resolvedEnd) {
        throw badRequest("Start date must not be after end date.");
    }
    return getSalesRangeSummary(resolvedStart, resolvedEnd);
}

export async function fetchReceiptByPaymentId(
    actor: AuthUser,
    paymentId: number,
): Promise<ReceiptDTO> {
    const receipt = await findReceiptByPaymentId(paymentId);
    if (!receipt) {
        throw notFound("Receipt not found.");
    }
    if (actor.role === ROLES.STAFF && receipt.staffId !== actor.id) {
        throw forbidden("You can only view receipts for your own visits.");
    }
    return receipt;
}
