import { Router, type Router as ExpressRouter } from "express";
import {
    getClientById,
    getClientHistory,
    getClients,
    patchClient,
    postClient,
} from "../controller/client.controller.ts";
import { requireAuth } from "../middleware/authMiddleware.ts";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validateMiddleware.ts";
import {
    clientSearchQuerySchema,
    createClientSchema,
    updateClientSchema,
} from "../validator/client.validator.ts";
import { idParamSchema } from "../validator/common.validator.ts";

const clientRouter: ExpressRouter = Router();

clientRouter.use(requireAuth);

clientRouter.get("/", validateQuery(clientSearchQuerySchema), getClients);
clientRouter.post("/", validateBody(createClientSchema), postClient);
clientRouter.get("/:id", validateParams(idParamSchema), getClientById);
clientRouter.patch(
    "/:id",
    validateParams(idParamSchema),
    validateBody(updateClientSchema),
    patchClient,
);
clientRouter.get(
    "/:id/history",
    validateParams(idParamSchema),
    getClientHistory,
);

export default clientRouter;
