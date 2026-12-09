import type { Request, Response } from "express";
import { sendSuccess } from "../helper/response.ts";
import {
    addClientRecord,
    editClientRecord,
    getClientRecord,
    getClientVisitHistory,
    searchClientRecords,
} from "../service/client.service.ts";
import type {
    CreateClientInput,
    UpdateClientInput,
} from "../validator/client.validator.ts";
import type { IdParam } from "../validator/common.validator.ts";

export async function getClients(_req: Request, res: Response): Promise<void> {
    const query = res.locals["query"] as { q: string };
    const clients = await searchClientRecords(query.q);
    sendSuccess(res, { clients });
}

export async function getClientById(_req: Request, res: Response): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const client = await getClientRecord(id);
    sendSuccess(res, { client });
}

export async function postClient(req: Request, res: Response): Promise<void> {
    const body = req.body as CreateClientInput;
    const client = await addClientRecord(body);
    sendSuccess(res, { client }, 201, "Client profile added.");
}

export async function patchClient(req: Request, res: Response): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const body = req.body as UpdateClientInput;
    const client = await editClientRecord(id, body);
    sendSuccess(res, { client }, 200, "Client profile updated.");
}

export async function getClientHistory(
    _req: Request,
    res: Response,
): Promise<void> {
    const { id } = res.locals["params"] as IdParam;
    const history = await getClientVisitHistory(id);
    sendSuccess(res, history);
}
