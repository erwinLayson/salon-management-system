import { notFound } from "../helper/appError.ts";
import {
    findClientById,
    findClientVisitHistory,
    insertClient,
    searchClients,
    updateClientById,
    type ClientDTO,
    type ClientVisitDTO,
} from "../model/client.model.ts";
import type {
    CreateClientInput,
    UpdateClientInput,
} from "../validator/client.validator.ts";

export async function searchClientRecords(queryText: string): Promise<ClientDTO[]> {
    return searchClients(queryText);
}

export async function getClientRecord(id: number): Promise<ClientDTO> {
    const client = await findClientById(id);
    if (!client) {
        throw notFound("Client profile not found.");
    }
    return client;
}

export async function addClientRecord(input: CreateClientInput): Promise<ClientDTO> {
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
    id: number,
    input: UpdateClientInput,
): Promise<ClientDTO> {
    const existing = await findClientById(id);
    if (!existing) {
        throw notFound("Client profile not found.");
    }

    const fields: Parameters<typeof updateClientById>[1] = {};
    if (input.name !== undefined) fields.name = input.name;
    if (input.phone !== undefined) fields.phone = input.phone;
    if (input.email !== undefined) fields.email = input.email;
    if (input.birthday !== undefined) fields.birthday = input.birthday;
    if (input.notes !== undefined) fields.notes = input.notes;

    await updateClientById(id, fields);
    const updated = await findClientById(id);
    if (!updated) {
        throw notFound("Client profile not found.");
    }
    return updated;
}

export async function getClientVisitHistory(
    clientId: number,
): Promise<{ client: ClientDTO; visits: ClientVisitDTO[] }> {
    const client = await getClientRecord(clientId);
    const visits = await findClientVisitHistory(clientId);
    return { client, visits };
}
