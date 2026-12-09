import { ROLES } from "../constant/index.ts";
import { forbidden, notFound } from "../helper/appError.ts";
import {
    findClientById,
    findClientVisitHistory,
    insertClient,
    searchClients,
    staffHasClientAppointment,
    updateClientById,
    type ClientDTO,
    type ClientVisitDTO,
} from "../model/client.model.ts";
import type { AuthUser } from "../types/index.ts";
import type {
    CreateClientInput,
    UpdateClientInput,
} from "../validator/client.validator.ts";

export async function searchClientRecords(
    actor: AuthUser,
    queryText: string,
): Promise<ClientDTO[]> {
    const scopedStaffId = actor.role === ROLES.STAFF ? actor.id : undefined;
    return searchClients(queryText, scopedStaffId);
}

export async function getClientRecord(
    actor: AuthUser,
    id: number,
): Promise<ClientDTO> {
    const scopedStaffId = actor.role === ROLES.STAFF ? actor.id : undefined;
    const client = await findClientById(id, undefined, scopedStaffId);
    if (!client) {
        throw notFound("Client profile not found.");
    }
    if (actor.role === ROLES.STAFF) {
        const hasAccess = await staffHasClientAppointment(id, actor.id);
        if (!hasAccess) {
            throw forbidden(
                "You can only access client records assigned to your appointments.",
            );
        }
    }
    return client;
}

export async function addClientRecord(
    actor: AuthUser,
    input: CreateClientInput,
): Promise<ClientDTO> {
    if (actor.role === ROLES.STAFF) {
        throw forbidden("Only the salon owner can register standalone clients.");
    }
    const id = await insertClient({
        name: input.name,
        phone: input.phone,
        email: input.email,
        birthday: input.birthday,
        notes: input.notes,
    });
    const created = await findClientById(id);
    if (!created) {
        throw notFound("Created client could not be loaded.");
    }
    return created;
}

export async function editClientRecord(
    actor: AuthUser,
    id: number,
    input: UpdateClientInput,
): Promise<ClientDTO> {
    const existing = await findClientById(id);
    if (!existing) {
        throw notFound("Client profile not found.");
    }

    if (actor.role === ROLES.STAFF) {
        const hasAccess = await staffHasClientAppointment(id, actor.id);
        if (!hasAccess) {
            throw forbidden(
                "You can only update notes for clients assigned to your appointments.",
            );
        }
        if (
            input.name !== undefined ||
            input.phone !== undefined ||
            input.email !== undefined ||
            input.birthday !== undefined
        ) {
            throw forbidden(
                "Staff members can only update client preferences and allergy notes.",
            );
        }
    }

    const fields: Parameters<typeof updateClientById>[1] = {};
    if (input.name !== undefined) fields.name = input.name;
    if (input.phone !== undefined) fields.phone = input.phone;
    if (input.email !== undefined) fields.email = input.email;
    if (input.birthday !== undefined) fields.birthday = input.birthday;
    if (input.notes !== undefined) fields.notes = input.notes;

    await updateClientById(id, fields);
    const scopedStaffId = actor.role === ROLES.STAFF ? actor.id : undefined;
    const updated = await findClientById(id, undefined, scopedStaffId);
    if (!updated) {
        throw notFound("Client profile not found.");
    }
    return updated;
}

export async function getClientVisitHistory(
    actor: AuthUser,
    clientId: number,
): Promise<{ client: ClientDTO; visits: ClientVisitDTO[] }> {
    const client = await getClientRecord(actor, clientId);
    const scopedStaffId = actor.role === ROLES.STAFF ? actor.id : undefined;
    const visits = await findClientVisitHistory(clientId, scopedStaffId);
    return { client, visits };
}
