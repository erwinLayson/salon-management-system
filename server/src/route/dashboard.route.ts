import { Router, type Router as ExpressRouter } from "express";
import { ROLES } from "../constant/index.ts";
import {
    getAdminOverview,
    getStaffOverview,
} from "../controller/dashboard.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import { requireRole } from "../middleware/roleMiddleware.ts";
import { validateQuery } from "../middleware/validateMiddleware.ts";
import {
    adminDashboardQuerySchema,
    staffDashboardQuerySchema,
} from "../validator/dashboard.validator.ts";

const dashboardRouter: ExpressRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
    "/admin",
    requireRole(ROLES.OWNER),
    validateQuery(adminDashboardQuerySchema),
    getAdminOverview,
);

dashboardRouter.get(
    "/staff",
    validateQuery(staffDashboardQuerySchema),
    getStaffOverview,
);

export default dashboardRouter;
