import { withTransaction } from "../config/database.ts";
import { ROLES } from "../constant/index.ts";
import { badRequest, notFound } from "../helper/appError.ts";
import { hashPassword } from "../helper/password.ts";
import { findAppointmentsByStaff, type AppointmentDTO } from "../model/appointment.model.ts";
import { findServicesByIds } from "../model/service.model.ts";
import {
    findAllStaff,
    findUserBasicById,
    insertUser,
    replaceStaffServices,
    updateUserById,
    upsertStaffSchedules,
    type StaffMemberDTO,
    type StaffScheduleDTO,
} from "../model/user.model.ts";
import type { AuthUser } from "../types/index.ts";
import type {
    CreateStaffInput,
    UpdateStaffInput,
    UpdateStaffScheduleInput,
    UpdateStaffServicesInput,
} from "../validator/staff.validator.ts";

const DEFAULT_WEEK_SCHEDULE: StaffScheduleDTO[] = [
    { dayOfWeek: 0, startTime: "09:00", endTime: "18:00", isWorking: false },
    { dayOfWeek: 1, startTime: "09:00", endTime: "18:00", isWorking: true },
    { dayOfWeek: 2, startTime: "09:00", endTime: "18:00", isWorking: true },
    { dayOfWeek: 3, startTime: "09:00", endTime: "18:00", isWorking: true },
    { dayOfWeek: 4, startTime: "09:00", endTime: "18:00", isWorking: true },
    { dayOfWeek: 5, startTime: "09:00", endTime: "18:00", isWorking: true },
    { dayOfWeek: 6, startTime: "09:00", endTime: "18:00", isWorking: true },
];

export async function listStaff(
    actor: AuthUser,
    includeInactive: boolean,
): Promise<StaffMemberDTO[]> {
    const showInactive = actor.role === ROLES.OWNER ? includeInactive : false;
    const members = await findAllStaff(showInactive);

    if (actor.role === ROLES.STAFF) {
        return members.map((member) =>
            member.id === actor.id
                ? member
                : {
                      ...member,
                      phone: null,
                      email: null,
                      schedules: [],
                  },
        );
    }

    return members;
}

export async function createStaffMember(
    input: CreateStaffInput,
): Promise<StaffMemberDTO> {
    const passwordHash = await hashPassword(input.password);

    const newStaffId = await withTransaction(async (conn) => {
        if (input.serviceIds.length > 0) {
            const foundServices = await findServicesByIds(input.serviceIds, conn);
            if (foundServices.length !== new Set(input.serviceIds).size) {
                throw badRequest("One or more selected services do not exist.");
            }
        }

        const userId = await insertUser(conn, {
            name: input.name,
            phone: input.phone,
            email: input.email,
            passwordHash,
            role: input.role,
            colorHex: input.colorHex,
        });

        const schedulesToSave =
            input.schedules && input.schedules.length > 0
                ? input.schedules
                : DEFAULT_WEEK_SCHEDULE;
        await upsertStaffSchedules(conn, userId, schedulesToSave);

        if (input.serviceIds.length > 0) {
            await replaceStaffServices(conn, userId, input.serviceIds);
        }

        return userId;
    });

    const all = await findAllStaff(true);
    const created = all.find((m) => m.id === newStaffId);
    if (!created) {
        throw notFound("Created staff profile could not be loaded.");
    }
    return created;
}

export async function updateStaffMember(
    staffId: number,
    input: UpdateStaffInput,
): Promise<StaffMemberDTO> {
    const existing = await findUserBasicById(staffId);
    if (!existing) {
        throw notFound("Staff profile not found.");
    }

    const updateFields: Parameters<typeof updateUserById>[1] = {};
    if (input.name !== undefined) updateFields.name = input.name;
    if (input.phone !== undefined) updateFields.phone = input.phone;
    if (input.email !== undefined) updateFields.email = input.email;
    if (input.role !== undefined) updateFields.role = input.role;
    if (input.colorHex !== undefined) updateFields.colorHex = input.colorHex;
    if (input.isActive !== undefined) updateFields.isActive = input.isActive;
    if (input.password !== undefined) {
        updateFields.passwordHash = await hashPassword(input.password);
    }

    if (
        updateFields.email === null &&
        existing.phone === null &&
        updateFields.phone === undefined
    ) {
        throw badRequest("Staff account must keep at least an email or phone number.");
    }
    if (
        updateFields.phone === null &&
        existing.email === null &&
        updateFields.email === undefined
    ) {
        throw badRequest("Staff account must keep at least an email or phone number.");
    }

    await updateUserById(staffId, updateFields);

    const all = await findAllStaff(true);
    const updated = all.find((m) => m.id === staffId);
    if (!updated) {
        throw notFound("Updated staff profile not found.");
    }
    return updated;
}

export async function setStaffSchedule(
    staffId: number,
    input: UpdateStaffScheduleInput,
): Promise<StaffMemberDTO> {
    const existing = await findUserBasicById(staffId);
    if (!existing) {
        throw notFound("Staff profile not found.");
    }

    await withTransaction(async (conn) => {
        await upsertStaffSchedules(conn, staffId, input.schedules);
    });

    const all = await findAllStaff(true);
    const updated = all.find((m) => m.id === staffId);
    if (!updated) {
        throw notFound("Staff profile not found.");
    }
    return updated;
}

export async function setStaffServices(
    staffId: number,
    input: UpdateStaffServicesInput,
): Promise<StaffMemberDTO> {
    const existing = await findUserBasicById(staffId);
    if (!existing) {
        throw notFound("Staff profile not found.");
    }

    await withTransaction(async (conn) => {
        if (input.serviceIds.length > 0) {
            const foundServices = await findServicesByIds(input.serviceIds, conn);
            if (foundServices.length !== new Set(input.serviceIds).size) {
                throw badRequest("One or more selected services do not exist.");
            }
        }
        await replaceStaffServices(conn, staffId, input.serviceIds);
    });

    const all = await findAllStaff(true);
    const updated = all.find((m) => m.id === staffId);
    if (!updated) {
        throw notFound("Staff profile not found.");
    }
    return updated;
}

export async function listStaffAppointments(staffId: number): Promise<{
    staffMember: StaffMemberDTO;
    appointments: AppointmentDTO[];
}> {
    const all = await findAllStaff(true);
    const staffMember = all.find((m) => m.id === staffId);
    if (!staffMember) {
        throw notFound("Staff profile not found.");
    }
    const appointments = await findAppointmentsByStaff(staffId, 50);
    return { staffMember, appointments };
}
