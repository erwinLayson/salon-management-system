import type { PoolConnection } from "mysql2/promise";
import { withTransaction } from "../config/database.ts";
import { SALON_DISPLAY_NAME } from "../constant/index.ts";
import { badRequest, conflict, notFound } from "../helper/appError.ts";
import {
    addMinutesToDateTime,
    extractTimePart,
    formatLocalDate,
    formatLocalDateTime,
    getDayOfWeek,
    normalizeDateTime,
    parseLocalDateTime,
} from "../helper/dateTime.ts";
import {
    findAppointmentByClientRequestId,
    findAppointmentById,
    findBookedSlotsForDate,
    findOverlappingBookedAppointment,
    insertAppointment,
    replaceAppointmentServices,
    type AppointmentDTO,
} from "../model/appointment.model.ts";
import { findClientIdByPhone, insertClient } from "../model/client.model.ts";
import {
    findCategories,
    findServices,
    findServicesByIds,
} from "../model/service.model.ts";
import {
    findAllStaff,
    findStaffScheduleForDay,
    type StaffMemberDTO,
    type StaffScheduleDTO,
} from "../model/user.model.ts";
import type {
    AvailabilityQuery,
    CreatePublicBookingInput,
} from "../validator/public.validator.ts";

export interface PublicStylistDTO {
    id: number;
    name: string;
    colorHex: string;
    serviceIds: number[];
    schedules: StaffScheduleDTO[];
}

export interface PublicCatalogDTO {
    salonName: string;
    categories: Array<{ id: number; name: string; sortOrder: number }>;
    services: Array<{
        id: number;
        categoryId: number;
        categoryName: string;
        name: string;
        price: number;
        durationMinutes: number;
    }>;
    stylists: PublicStylistDTO[];
}

export interface PublicTimeSlotDTO {
    time: string;
    stylistIds: number[];
}

export interface PublicBookingConfirmationDTO {
    bookingId: number;
    referenceCode: string;
    salonName: string;
    customerName: string;
    stylistId: number;
    stylistName: string;
    stylistColorHex: string;
    startAt: string;
    endAt: string;
    totalPrice: number;
    totalDurationMinutes: number;
    services: Array<{
        name: string;
        price: number;
        durationMinutes: number;
    }>;
}

const SLOT_INTERVAL_MINUTES = 30;
const MIN_LEAD_MINUTES = 15;

function timeToMinutes(hhmm: string): number {
    const [hh = "0", mm = "0"] = hhmm.split(":");
    return Number(hh) * 60 + Number(mm);
}

function minutesToTime(totalMinutes: number): string {
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const mm = String(totalMinutes % 60).padStart(2, "0");
    return `${hh}:${mm}`;
}

function stylistOffersServices(
    stylist: StaffMemberDTO,
    serviceIds: number[],
): boolean {
    if (stylist.serviceIds.length === 0) {
        return false;
    }
    return serviceIds.every((id) => stylist.serviceIds.includes(id));
}

function toConfirmation(
    appt: AppointmentDTO,
    fallbackName?: string,
): PublicBookingConfirmationDTO {
    return {
        bookingId: appt.id,
        referenceCode: `BK-${String(appt.id).padStart(5, "0")}`,
        salonName: SALON_DISPLAY_NAME,
        customerName: appt.clientName ?? fallbackName ?? "Guest",
        stylistId: appt.staffId,
        stylistName: appt.staffName,
        stylistColorHex: appt.staffColorHex,
        startAt: appt.startAt,
        endAt: appt.endAt,
        totalPrice: appt.totalPrice,
        totalDurationMinutes: appt.totalDurationMinutes,
        services: appt.services.map((s) => ({
            name: s.name,
            price: s.price,
            durationMinutes: s.durationMinutes,
        })),
    };
}

export async function getPublicCatalog(): Promise<PublicCatalogDTO> {
    const [categories, services, staff] = await Promise.all([
        findCategories(false),
        findServices({ includeInactive: false }),
        findAllStaff(false),
    ]);

    const stylists: PublicStylistDTO[] = staff
        .filter((member) => member.serviceIds.length > 0)
        .map((member) => ({
            id: member.id,
            name: member.name,
            colorHex: member.colorHex,
            serviceIds: member.serviceIds,
            schedules: member.schedules,
        }));

    return {
        salonName: SALON_DISPLAY_NAME,
        categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            sortOrder: c.sortOrder,
        })),
        services: services.map((s) => ({
            id: s.id,
            categoryId: s.categoryId,
            categoryName: s.categoryName,
            name: s.name,
            price: s.price,
            durationMinutes: s.durationMinutes,
        })),
        stylists,
    };
}

export async function getPublicAvailability(
    query: AvailabilityQuery,
): Promise<{
    date: string;
    totalDurationMinutes: number;
    slots: PublicTimeSlotDTO[];
}> {
    const services = await findServicesByIds(query.serviceIds);
    const serviceById = new Map(services.map((s) => [s.id, s]));

    let totalDuration = 0;
    for (const sid of query.serviceIds) {
        const svc = serviceById.get(sid);
        if (!svc || !svc.isActive) {
            throw badRequest("One or more selected services are unavailable.");
        }
        totalDuration += svc.durationMinutes;
    }

    const activeStaff = await findAllStaff(false);
    const eligibleStylists = activeStaff.filter((member) => {
        if (query.staffId !== undefined && member.id !== query.staffId) {
            return false;
        }
        return stylistOffersServices(member, query.serviceIds);
    });

    if (eligibleStylists.length === 0) {
        return {
            date: query.date,
            totalDurationMinutes: totalDuration,
            slots: [],
        };
    }

    const dayOfWeek = getDayOfWeek(query.date);
    const bookedRows = await findBookedSlotsForDate(
        query.date,
        eligibleStylists.map((s) => s.id),
    );

    const bookedByStaff = new Map<
        number,
        Array<{ startMin: number; endMin: number }>
    >();
    for (const row of bookedRows) {
        const list = bookedByStaff.get(row.staff_id) ?? [];
        const startMin =
            row.start_at.slice(0, 10) < query.date
                ? 0
                : timeToMinutes(row.start_at.slice(11, 16));
        const endMin =
            row.end_at.slice(0, 10) > query.date
                ? 24 * 60
                : timeToMinutes(row.end_at.slice(11, 16));
        list.push({ startMin, endMin });
        bookedByStaff.set(row.staff_id, list);
    }

    const now = new Date();
    const todayStr = formatLocalDate(now);
    const isPastDate = query.date < todayStr;
    if (isPastDate) {
        return {
            date: query.date,
            totalDurationMinutes: totalDuration,
            slots: [],
        };
    }

    const minStartMinutes =
        query.date === todayStr
            ? now.getHours() * 60 + now.getMinutes() + MIN_LEAD_MINUTES
            : 0;

    const slotStylistsMap = new Map<string, number[]>();

    for (const stylist of eligibleStylists) {
        const daySchedule = stylist.schedules.find(
            (s) => s.dayOfWeek === dayOfWeek,
        );
        if (!daySchedule || !daySchedule.isWorking) {
            continue;
        }

        const shiftStart = timeToMinutes(daySchedule.startTime);
        const shiftEnd = timeToMinutes(daySchedule.endTime);
        const busyRanges = bookedByStaff.get(stylist.id) ?? [];

        for (
            let startMin = shiftStart;
            startMin + totalDuration <= shiftEnd;
            startMin += SLOT_INTERVAL_MINUTES
        ) {
            if (startMin < minStartMinutes) {
                continue;
            }
            const endMin = startMin + totalDuration;
            const overlaps = busyRanges.some(
                (busy) => busy.startMin < endMin && busy.endMin > startMin,
            );
            if (!overlaps) {
                const timeStr = minutesToTime(startMin);
                const list = slotStylistsMap.get(timeStr) ?? [];
                list.push(stylist.id);
                slotStylistsMap.set(timeStr, list);
            }
        }
    }

    const slots: PublicTimeSlotDTO[] = Array.from(slotStylistsMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([time, stylistIds]) => ({ time, stylistIds }));

    return {
        date: query.date,
        totalDurationMinutes: totalDuration,
        slots,
    };
}

async function isStylistAvailableInTx(
    conn: PoolConnection,
    stylistId: number,
    startAt: string,
    endAt: string,
): Promise<boolean> {
    const dayOfWeek = getDayOfWeek(startAt);
    const daySchedule = await findStaffScheduleForDay(stylistId, dayOfWeek, conn);
    if (!daySchedule || !daySchedule.isWorking) {
        return false;
    }

    const crossesMidnight = startAt.slice(0, 10) !== endAt.slice(0, 10);
    if (crossesMidnight) {
        return false;
    }

    const startTime = extractTimePart(startAt);
    const endTime = extractTimePart(endAt);
    if (startTime < daySchedule.startTime || endTime > daySchedule.endTime) {
        return false;
    }

    const overlap = await findOverlappingBookedAppointment(conn, {
        staffId: stylistId,
        startAt,
        endAt,
    });
    return overlap === null;
}

export async function createPublicBooking(
    input: CreatePublicBookingInput,
): Promise<{ booking: PublicBookingConfirmationDTO; deduplicated: boolean }> {
    if (input.clientRequestId) {
        const existing = await findAppointmentByClientRequestId(
            input.clientRequestId,
        );
        if (existing) {
            return {
                booking: toConfirmation(existing, input.name),
                deduplicated: true,
            };
        }
    }

    const normalizedStartAt = normalizeDateTime(input.startAt);
    const requestedDate = parseLocalDateTime(normalizedStartAt);
    if (requestedDate.getTime() <= Date.now()) {
        throw badRequest("Please select a future date and time.");
    }

    const activeStaff = await findAllStaff(false);

    const bookingId = await withTransaction(async (conn) => {
        if (input.clientRequestId) {
            const existingTx = await findAppointmentByClientRequestId(
                input.clientRequestId,
                conn,
            );
            if (existingTx) {
                return existingTx.id;
            }
        }

        const foundServices = await findServicesByIds(input.serviceIds, conn);
        const serviceById = new Map(foundServices.map((s) => [s.id, s]));

        const snapshots: Array<{
            serviceId: number;
            name: string;
            price: number;
            durationMinutes: number;
        }> = [];
        let totalDuration = 0;

        for (const sid of input.serviceIds) {
            const svc = serviceById.get(sid);
            if (!svc || !svc.isActive) {
                throw badRequest("One or more selected services are unavailable.");
            }
            snapshots.push({
                serviceId: svc.id,
                name: svc.name,
                price: svc.price,
                durationMinutes: svc.durationMinutes,
            });
            totalDuration += svc.durationMinutes;
        }

        const endAt = addMinutesToDateTime(normalizedStartAt, totalDuration);

        const candidates = activeStaff.filter((member) => {
            if (input.staffId !== null && member.id !== input.staffId) {
                return false;
            }
            return stylistOffersServices(member, input.serviceIds);
        });

        if (candidates.length === 0) {
            throw badRequest(
                "No stylist is currently assigned to all selected services.",
            );
        }

        let assignedStylistId: number | null = null;
        for (const candidate of candidates) {
            const available = await isStylistAvailableInTx(
                conn,
                candidate.id,
                normalizedStartAt,
                endAt,
            );
            if (available) {
                assignedStylistId = candidate.id;
                break;
            }
        }

        if (assignedStylistId === null) {
            throw conflict(
                "Sorry, that time slot was just taken. Please pick another time.",
                "SLOT_UNAVAILABLE",
            );
        }

        let clientId = await findClientIdByPhone(input.phone, conn);
        if (clientId === null) {
            clientId = await insertClient(
                {
                    name: input.name,
                    phone: input.phone,
                    email: input.email ?? null,
                    notes: null,
                },
                conn,
            );
        }

        const newId = await insertAppointment(conn, {
            clientId,
            staffId: assignedStylistId,
            startAt: normalizedStartAt,
            endAt,
            isWalkIn: false,
            notes: input.notes ?? null,
            clientRequestId: input.clientRequestId ?? null,
            createdBy: null,
        });

        await replaceAppointmentServices(conn, newId, snapshots);
        return newId;
    });

    const created = await findAppointmentById(bookingId);
    if (!created) {
        throw notFound("Booking could not be loaded after creation.");
    }

    return {
        booking: toConfirmation(created, input.name),
        deduplicated: false,
    };
}

export function getPublicServerTime(): string {
    return formatLocalDateTime(new Date());
}
