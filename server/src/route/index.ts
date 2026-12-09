import { Router, type Router as ExpressRouter } from "express";
import { checkHealth } from "../controller/health.controller.ts";
import appointmentRouter from "./appointment.route.ts";
import authRouter from "./auth.route.ts";
import clientRouter from "./client.route.ts";
import dashboardRouter from "./dashboard.route.ts";
import { paymentRouter, salesRouter } from "./payment.route.ts";
import publicRouter from "./public.route.ts";
import { categoryRouter, serviceRouter } from "./service.route.ts";
import staffRouter from "./staff.route.ts";

const apiRouter: ExpressRouter = Router();

apiRouter.get("/health", checkHealth);
apiRouter.use("/public", publicRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/staff", staffRouter);
apiRouter.use("/categories", categoryRouter);
apiRouter.use("/services", serviceRouter);
apiRouter.use("/clients", clientRouter);
apiRouter.use("/appointments", appointmentRouter);
apiRouter.use("/sales", salesRouter);
apiRouter.use("/payments", paymentRouter);

export default apiRouter;
