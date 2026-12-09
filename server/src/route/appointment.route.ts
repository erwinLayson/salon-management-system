import { Router, type Router as ExpressRouter } from "express";
import {
    getAppointmentById,
    getAppointments,
    patchAppointment,
    patchAppointmentStatus,
    postAppointment,
} from "../controller/appointment.controller.ts";
import { postAppointmentPayment } from "../controller/payment.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validateMiddleware.ts";
import {
    createAppointmentSchema,
    listAppointmentsQuerySchema,
    updateAppointmentSchema,
    updateAppointmentStatusSchema,
} from "../validator/appointment.validator.ts";
import { idParamSchema } from "../validator/common.validator.ts";
import { recordPaymentSchema } from "../validator/payment.validator.ts";

const appointmentRouter: ExpressRouter = Router();

appointmentRouter.use(requireAuth);

appointmentRouter.get(
    "/",
    validateQuery(listAppointmentsQuerySchema),
    getAppointments,
);
appointmentRouter.post(
    "/",
    validateBody(createAppointmentSchema),
    postAppointment,
);
appointmentRouter.get("/:id", validateParams(idParamSchema), getAppointmentById);
appointmentRouter.patch(
    "/:id",
    validateParams(idParamSchema),
    validateBody(updateAppointmentSchema),
    patchAppointment,
);
appointmentRouter.patch(
    "/:id/status",
    validateParams(idParamSchema),
    validateBody(updateAppointmentStatusSchema),
    patchAppointmentStatus,
);
appointmentRouter.post(
    "/:id/payments",
    validateParams(idParamSchema),
    validateBody(recordPaymentSchema),
    postAppointmentPayment,
);

export default appointmentRouter;
