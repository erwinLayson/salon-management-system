import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    addCategory,
    addService,
    editCategory,
    editService,
    listCategories,
    listServices,
    toggleServiceStatus,
} from "../service/service.service.ts";
import type { IdParam } from "../validator/common.validator.ts";
import type {
    CreateCategoryInput,
    CreateServiceInput,
    ListServicesQuery,
    ToggleServiceStatusInput,
    UpdateCategoryInput,
    UpdateServiceInput,
} from "../validator/service.validator.ts";

export async function getCategories(_req: Request, res: Response): Promise<void> {
    const query = res.locals["query"] as { includeInactive: boolean };
    const categories = await listCategories(query.includeInactive);
    sendSuccess(res, { categories });
}

export async function postCategory(req: Request, res: Response): Promise<void> {
    const body = req.body as CreateCategoryInput;
    const category = await addCategory(body);
    sendSuccess(res, { category }, 201, "Category created.");
}

export async function patchCategory(req: Request, res: Response): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateCategoryInput;
    const category = await editCategory(id, body);
    sendSuccess(res, { category }, 200, "Category updated.");
}

export async function getServices(_req: Request, res: Response): Promise<void> {
    const query = res.locals["query"] as ListServicesQuery;
    const services = await listServices(query);
    sendSuccess(res, { services });
}

export async function postService(req: Request, res: Response): Promise<void> {
    const body = req.body as CreateServiceInput;
    const service = await addService(body);
    sendSuccess(res, { service }, 201, "Service added.");
}

export async function patchService(req: Request, res: Response): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateServiceInput;
    const service = await editService(id, body);
    sendSuccess(res, { service }, 200, "Service updated.");
}

export async function patchServiceStatus(
    req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as ToggleServiceStatusInput;
    const service = await toggleServiceStatus(id, body.isActive);
    sendSuccess(
        res,
        { service },
        200,
        body.isActive ? "Service activated." : "Service deactivated.",
    );
}
