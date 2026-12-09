import { badRequest, notFound } from "../helper/appError.ts";
import {
    findCategories,
    findCategoryById,
    findServiceById,
    findServices,
    insertCategory,
    insertService,
    updateCategoryById,
    updateServiceById,
    type ServiceCategoryDTO,
    type ServiceDTO,
} from "../model/service.model.ts";
import type {
    CreateCategoryInput,
    CreateServiceInput,
    ListServicesQuery,
    UpdateCategoryInput,
    UpdateServiceInput,
} from "../validator/service.validator.ts";

export async function listCategories(
    includeInactive: boolean,
): Promise<ServiceCategoryDTO[]> {
    return findCategories(includeInactive);
}

export async function addCategory(
    input: CreateCategoryInput,
): Promise<ServiceCategoryDTO> {
    const id = await insertCategory(input);
    const created = await findCategoryById(id);
    if (!created) {
        throw notFound("Created category could not be loaded.");
    }
    return created;
}

export async function editCategory(
    id: number,
    input: UpdateCategoryInput,
): Promise<ServiceCategoryDTO> {
    const existing = await findCategoryById(id);
    if (!existing) {
        throw notFound("Service category not found.");
    }

    const fields: Parameters<typeof updateCategoryById>[1] = {};
    if (input.name !== undefined) fields.name = input.name;
    if (input.sortOrder !== undefined) fields.sortOrder = input.sortOrder;
    if (input.isActive !== undefined) fields.isActive = input.isActive;

    await updateCategoryById(id, fields);
    const updated = await findCategoryById(id);
    if (!updated) {
        throw notFound("Service category not found.");
    }
    return updated;
}

export async function listServices(
    query: ListServicesQuery,
): Promise<ServiceDTO[]> {
    const filters: Parameters<typeof findServices>[0] = {
        includeInactive: query.includeInactive,
    };
    if (query.categoryId !== undefined) {
        filters.categoryId = query.categoryId;
    }
    return findServices(filters);
}

export async function addService(input: CreateServiceInput): Promise<ServiceDTO> {
    const category = await findCategoryById(input.categoryId);
    if (!category) {
        throw badRequest("Selected service category does not exist.");
    }

    const id = await insertService(input);
    const created = await findServiceById(id);
    if (!created) {
        throw notFound("Created service could not be loaded.");
    }
    return created;
}

export async function editService(
    id: number,
    input: UpdateServiceInput,
): Promise<ServiceDTO> {
    const existing = await findServiceById(id);
    if (!existing) {
        throw notFound("Service not found.");
    }

    if (input.categoryId !== undefined) {
        const category = await findCategoryById(input.categoryId);
        if (!category) {
            throw badRequest("Selected service category does not exist.");
        }
    }

    const fields: Parameters<typeof updateServiceById>[1] = {};
    if (input.categoryId !== undefined) fields.categoryId = input.categoryId;
    if (input.name !== undefined) fields.name = input.name;
    if (input.price !== undefined) fields.price = input.price;
    if (input.durationMinutes !== undefined) {
        fields.durationMinutes = input.durationMinutes;
    }
    if (input.isActive !== undefined) fields.isActive = input.isActive;

    await updateServiceById(id, fields);
    const updated = await findServiceById(id);
    if (!updated) {
        throw notFound("Service not found.");
    }
    return updated;
}

export async function toggleServiceStatus(
    id: number,
    isActive: boolean,
): Promise<ServiceDTO> {
    const existing = await findServiceById(id);
    if (!existing) {
        throw notFound("Service not found.");
    }

    await updateServiceById(id, { isActive });
    const updated = await findServiceById(id);
    if (!updated) {
        throw notFound("Service not found.");
    }
    return updated;
}
