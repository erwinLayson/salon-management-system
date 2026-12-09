import { Router, type Router as ExpressRouter } from "express";
import { login, logout, me } from "../controller/auth.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import { validateBody } from "../middleware/validateMiddleware.ts";
import { loginSchema } from "../validator/auth.validator.ts";

const authRouter: ExpressRouter = Router();

authRouter.post("/login", validateBody(loginSchema), login);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);

export default authRouter;
