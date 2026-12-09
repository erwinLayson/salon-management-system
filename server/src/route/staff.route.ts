import { Router, type Router as ExpressRouter } from "express";
import { ROLES } from "../constant/index.ts";
import {
    getStaff,
    getStaffAppointments,
    patchStaff,
    postStaff,
    putStaffSchedule,
    putStaffServices,
} from "../controller/staff.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import { requireRole } from "../middleware/roleMiddleware.ts";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validateMiddleware.ts";
import {
    idParamSchema,
    optionalIncludeInactiveQuerySchema,
} from "../validator/common.validator.ts";
import {
    createStaffSchema,
    updateStaffScheduleSchema,
    updateStaffSchema,
    updateStaffServicesSchema,
} from "../validator/staff.validator.ts";

const staffRouter: ExpressRouter = Router();

staffRouter.use(requireAuth);

staffRouter.get(
    "/",
    validateQuery(optionalIncludeInactiveQuerySchema),
    getStaff,
);

staffRouter.post(
    "/",
    requireRole(ROLES.OWNER),
    validateBody(createStaffSchema),
    postStaff,
);

staffRouter.patch(
    "/:id",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(updateStaffSchema),
    patchStaff,
);

staffRouter.put(
    "/:id/schedule",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(updateStaffScheduleSchema),
    putStaffSchedule,
);

staffRouter.put(
    "/:id/services",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(updateStaffServicesSchema),
    putStaffServices,
);

staffRouter.get(
    "/:id/appointments",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    getStaffAppointments,
);

export default staffRouter;
