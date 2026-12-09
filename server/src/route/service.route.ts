import { Router, type Router as ExpressRouter } from "express";
import { ROLES } from "../constant/index.ts";
import {
    getCategories,
    getServices,
    patchCategory,
    patchService,
    patchServiceStatus,
    postCategory,
    postService,
} from "../controller/service.controller.ts";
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
    createCategorySchema,
    createServiceSchema,
    listServicesQuerySchema,
    toggleServiceStatusSchema,
    updateCategorySchema,
    updateServiceSchema,
} from "../validator/service.validator.ts";

export const categoryRouter: ExpressRouter = Router();
categoryRouter.use(requireAuth);

categoryRouter.get(
    "/",
    validateQuery(optionalIncludeInactiveQuerySchema),
    getCategories,
);
categoryRouter.post(
    "/",
    requireRole(ROLES.OWNER),
    validateBody(createCategorySchema),
    postCategory,
);
categoryRouter.patch(
    "/:id",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(updateCategorySchema),
    patchCategory,
);

export const serviceRouter: ExpressRouter = Router();
serviceRouter.use(requireAuth);

serviceRouter.get("/", validateQuery(listServicesQuerySchema), getServices);
serviceRouter.post(
    "/",
    requireRole(ROLES.OWNER),
    validateBody(createServiceSchema),
    postService,
);
serviceRouter.patch(
    "/:id",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(updateServiceSchema),
    patchService,
);
serviceRouter.patch(
    "/:id/status",
    requireRole(ROLES.OWNER),
    validateParams(idParamSchema),
    validateBody(toggleServiceStatusSchema),
    patchServiceStatus,
);
