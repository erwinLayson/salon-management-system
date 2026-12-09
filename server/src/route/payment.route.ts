import { Router, type Router as ExpressRouter } from "express";
import { ROLES } from "../constant/index.ts";
import {
    getDailySales,
    getPaymentReceipt,
} from "../controller/payment.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import { requireRole } from "../middleware/roleMiddleware.ts";
import {
    validateParams,
    validateQuery,
} from "../middleware/validateMiddleware.ts";
import { idParamSchema } from "../validator/common.validator.ts";
import { dailySalesQuerySchema } from "../validator/payment.validator.ts";

export const salesRouter: ExpressRouter = Router();
salesRouter.use(requireAuth);

salesRouter.get(
    "/daily",
    requireRole(ROLES.OWNER),
    validateQuery(dailySalesQuerySchema),
    getDailySales,
);

export const paymentRouter: ExpressRouter = Router();
paymentRouter.use(requireAuth);

paymentRouter.get(
    "/:id/receipt",
    validateParams(idParamSchema),
    getPaymentReceipt,
);
