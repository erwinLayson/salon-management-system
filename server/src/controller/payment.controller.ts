import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    fetchDailySalesSummary,
    fetchReceiptByPaymentId,
    fetchSalesRangeSummary,
    recordAppointmentPayment,
} from "../service/payment.service.ts";
import type { IdParam } from "../validator/common.validator.ts";
import type {
    DailySalesQuery,
    RecordPaymentInput,
    SalesRangeQuery,
} from "../validator/payment.validator.ts";

export async function postAppointmentPayment(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as RecordPaymentInput;
    const { receipt, deduplicated } = await recordAppointmentPayment(
        req.user!,
        id,
        body,
    );
    sendSuccess(
        res,
        { receipt, deduplicated },
        deduplicated ? 200 : 201,
        "Payment recorded.",
    );
}

export async function getDailySales(
    _req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as DailySalesQuery;
    const summary = await fetchDailySalesSummary(query.date);
    sendSuccess(res, summary);
}

export async function getSalesSummary(
    _req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as SalesRangeQuery;
    const summary = await fetchSalesRangeSummary(query.startDate, query.endDate);
    sendSuccess(res, summary);
}

export async function getPaymentReceipt(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const receipt = await fetchReceiptByPaymentId(req.user!, id);
    sendSuccess(res, { receipt });
}
