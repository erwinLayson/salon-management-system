import { Router, type Router as ExpressRouter } from "express";
import {
    fetchPublicAvailability,
    fetchPublicCatalog,
    postPublicBooking,
} from "../controller/public.controller.ts";
import { createSimpleRateLimiter } from "../middleware/rateLimitMiddleware.ts";
import {
    validateBody,
    validateQuery,
} from "../middleware/validateMiddleware.ts";
import {
    availabilityQuerySchema,
    createPublicBookingSchema,
} from "../validator/public.validator.ts";

const publicRouter: ExpressRouter = Router();

const bookingRateLimiter = createSimpleRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
});

publicRouter.get("/catalog", fetchPublicCatalog);
publicRouter.get(
    "/availability",
    validateQuery(availabilityQuerySchema),
    fetchPublicAvailability,
);
publicRouter.post(
    "/bookings",
    bookingRateLimiter,
    validateBody(createPublicBookingSchema),
    postPublicBooking,
);

export default publicRouter;
