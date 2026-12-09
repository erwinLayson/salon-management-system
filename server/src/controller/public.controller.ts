import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    createPublicBooking,
    getPublicAvailability,
    getPublicCatalog,
} from "../service/public.service.ts";
import type {
    AvailabilityQuery,
    CreatePublicBookingInput,
} from "../validator/public.validator.ts";

export async function fetchPublicCatalog(
    _req: Request,
    res: Response,
): Promise<void> {
    const catalog = await getPublicCatalog();
    sendSuccess(res, catalog);
}

export async function fetchPublicAvailability(
    _req: Request,
    res: Response,
): Promise<void> {
    const query = res.locals["query"] as AvailabilityQuery;
    const availability = await getPublicAvailability(query);
    sendSuccess(res, availability);
}

export async function postPublicBooking(
    req: Request,
    res: Response,
): Promise<void> {
    const body = req.body as CreatePublicBookingInput;
    const { booking, deduplicated } = await createPublicBooking(body);
    sendSuccess(
        res,
        { booking, deduplicated },
        deduplicated ? 200 : 201,
        "Your appointment is booked!",
    );
}
