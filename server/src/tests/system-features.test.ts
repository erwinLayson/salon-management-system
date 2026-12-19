import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createApp } from "../app.ts";
import {
    closeDatabasePool,
    pool,
    testDatabaseConnection,
} from "../config/database.ts";
import { formatLocalDate } from "../helper/dateTime.ts";

interface Envelope<T> {
    success: boolean;
    data: T;
    message?: string;
    code?: string;
    details?: unknown;
}

interface AuthUser {
    id: number;
    role: "owner" | "staff";
    email: string | null;
}

interface StaffMember extends AuthUser {
    name: string;
    phone: string | null;
    colorHex: string;
    schedules: Array<{
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isWorking: boolean;
    }>;
    serviceIds: number[];
}

interface ServiceItem {
    id: number;
    name: string;
    price: number;
    isActive: boolean;
}

interface AppointmentItem {
    id: number;
    staffId: number;
    status: string;
    referenceCode: string;
    totalPrice: number;
}

interface Receipt {
    paymentId: number;
    appointmentId: number;
    receiptNumber: string;
    amount: number;
    method: string;
    clientName: string;
    staffId: number;
    services: Array<{ name: string; price: number }>;
}

test.after(async () => {
    await closeDatabasePool();
});

test("System feature coverage across owner, staff, and public booking pages", async (t) => {
    try {
        await testDatabaseConnection();
    } catch {
        t.skip("MySQL is not running on configured DB_HOST:DB_PORT");
        return;
    }

    const app = createApp();
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const s = app.listen(0, () => resolve(s));
    });

    const baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}/api`;
    const suffix = randomUUID().slice(0, 8);
    const createdAppointmentIds: number[] = [];
    const createdClientIds: number[] = [];
    const createdServiceIds: number[] = [];
    const createdCategoryIds: number[] = [];
    const createdStaffIds: number[] = [];

    const request = async <T>(
        path: string,
        init: RequestInit = {},
    ): Promise<{ status: number; body: Envelope<T>; headers: Headers }> => {
        const response = await fetch(`${baseUrl}${path}`, init);
        const body = (await response.json()) as Envelope<T>;
        return { status: response.status, body, headers: response.headers };
    };

    const jsonRequest = (
        method: string,
        payload: unknown,
        cookie?: string,
    ): RequestInit => ({
        method,
        headers: {
            "Content-Type": "application/json",
            ...(cookie ? { Cookie: cookie } : {}),
        },
        body: JSON.stringify(payload),
    });

    const get = (cookie?: string): RequestInit => ({
        headers: cookie ? { Cookie: cookie } : {},
    });

    const login = async (identifier: string) => {
        const response = await request<{ user: AuthUser }>(
            "/auth/login",
            jsonRequest("POST", {
                identifier,
                password: "password123",
            }),
        );
        assert.equal(response.status, 200);
        const cookie = response.headers.get("set-cookie")?.split(";")[0] ?? "";
        assert.ok(cookie.length > 0);
        return { cookie, user: response.body.data.user };
    };

    try {
        const owner = await login("owner@salonease.local");
        const ana = await login("ana@salonease.local");
        const leo = await login("leo@salonease.local");

        const date = new Date();
        date.setDate(date.getDate() + 21);
        while (date.getDay() === 0) {
            date.setDate(date.getDate() + 1);
        }
        const anchorDate = formatLocalDate(date);

        const staffResponse = await request<{ staff: StaffMember[] }>(
            "/staff",
            get(owner.cookie),
        );
        assert.equal(staffResponse.status, 200);
        const anaMember = staffResponse.body.data.staff.find(
            (member) => member.email === "ana@salonease.local",
        );
        assert.ok(anaMember);
        assert.ok(anaMember.serviceIds.length > 0);
        const hairServiceId = anaMember.serviceIds[0]!;

        await t.test("Login page and auth session expose role-aware data", async () => {
            const badLogin = await request(
                "/auth/login",
                jsonRequest("POST", {
                    identifier: "owner@salonease.local",
                    password: "wrong-password",
                }),
            );
            assert.equal(badLogin.status, 401);
            assert.equal(badLogin.body.code, "UNAUTHORIZED");

            const ownerMe = await request<{ user: AuthUser; schedules: unknown[] }>(
                "/auth/me",
                get(owner.cookie),
            );
            assert.equal(ownerMe.status, 200);
            assert.equal(ownerMe.body.data.user.role, "owner");
            assert.ok(Array.isArray(ownerMe.body.data.schedules));

            const staffMe = await request<{
                user: AuthUser;
                schedules: Array<{ dayOfWeek: number; isWorking: boolean }>;
            }>("/auth/me", get(ana.cookie));
            assert.equal(staffMe.status, 200);
            assert.equal(staffMe.body.data.user.role, "staff");
            assert.equal(staffMe.body.data.schedules.length, 7);
            assert.deepEqual(
                staffMe.body.data.schedules.map((s) => s.dayOfWeek).sort(),
                [0, 1, 2, 3, 4, 5, 6],
            );

            const logout = await request<{ loggedOut: boolean }>(
                "/auth/logout",
                { method: "POST", headers: { Cookie: ana.cookie } },
            );
            assert.equal(logout.status, 200);
            assert.equal(logout.body.data.loggedOut, true);
        });

        await t.test("Guarded role pages reject anonymous requests", async () => {
            for (const path of [
                "/auth/me",
                "/dashboard/admin",
                "/dashboard/staff",
                "/appointments",
                "/clients",
                "/services",
                "/staff",
                "/sales/summary",
                "/sales/daily",
            ]) {
                const response = await request(path);
                assert.equal(response.status, 401, `${path} should require auth`);
            }
        });

        await t.test("Owner dashboard and reports return period-aware analytics", async () => {
            const expectations = [
                { period: "daily", trends: 14 },
                { period: "weekly", trends: 8 },
                { period: "monthly", trends: 6 },
            ] as const;
            for (const expected of expectations) {
                const response = await request<{
                    anchorDate: string;
                    period: string;
                    stats: { totalClients: number; todayAppointments: number };
                    revenueAnalytics: { trends: unknown[]; byMethod: unknown };
                    upcomingAppointments: unknown[];
                    popularServices: unknown[];
                    recentTransactions: unknown[];
                }>(
                    `/dashboard/admin?period=${expected.period}&date=${anchorDate}`,
                    get(owner.cookie),
                );
                assert.equal(response.status, 200);
                assert.equal(response.body.data.period, expected.period);
                assert.equal(response.body.data.anchorDate, anchorDate);
                assert.equal(
                    response.body.data.revenueAnalytics.trends.length,
                    expected.trends,
                );
                assert.ok(response.body.data.stats.totalClients >= 0);
                assert.ok(Array.isArray(response.body.data.upcomingAppointments));
                assert.ok(Array.isArray(response.body.data.popularServices));
                assert.ok(Array.isArray(response.body.data.recentTransactions));
            }

            const invalidPeriod = await request(
                "/dashboard/admin?period=yearly",
                get(owner.cookie),
            );
            assert.equal(invalidPeriod.status, 400);

            const forbidden = await request(
                "/dashboard/admin",
                get(ana.cookie),
            );
            assert.equal(forbidden.status, 403);
        });

        await t.test("Calendar page creates, lists, updates, and scopes appointments", async () => {
            const clientResponse = await request<{ client: { id: number } }>(
                "/clients",
                jsonRequest("POST", {
                    name: `System Test Client ${suffix}`,
                    phone: `0900${suffix}`,
                    email: "",
                    birthday: "",
                    notes: "",
                }, owner.cookie),
            );
            assert.equal(clientResponse.status, 201);
            const clientId = clientResponse.body.data.client.id;
            createdClientIds.push(clientId);

            const create = await request<{ appointment: AppointmentItem }>(
                "/appointments",
                jsonRequest("POST", {
                    clientId,
                    staffId: anaMember.id,
                    serviceIds: [hairServiceId],
                    startAt: `${anchorDate} 09:00`,
                    isWalkIn: false,
                    notes: "System calendar test",
                    clientRequestId: randomUUID(),
                }, owner.cookie),
            );
            assert.equal(create.status, 201);
            const appointmentId = create.body.data.appointment.id;
            createdAppointmentIds.push(appointmentId);
            assert.match(create.body.data.appointment.referenceCode, /^BK-\d{5}$/);
            assert.ok(create.body.data.appointment.totalPrice > 0);

            const list = await request<{
                view: string;
                anchorDate: string;
                appointments: AppointmentItem[];
            }>(
                `/appointments?view=day&date=${anchorDate}&staffId=${anaMember.id}`,
                get(owner.cookie),
            );
            assert.equal(list.status, 200);
            assert.equal(list.body.data.view, "day");
            assert.ok(
                list.body.data.appointments.some((a) => a.id === appointmentId),
            );

            const detailOwner = await request<{ appointment: AppointmentItem }>(
                `/appointments/${appointmentId}`,
                get(owner.cookie),
            );
            assert.equal(detailOwner.status, 200);
            const detailStaff = await request<{ appointment: AppointmentItem }>(
                `/appointments/${appointmentId}`,
                get(ana.cookie),
            );
            assert.equal(detailStaff.status, 200);
            const otherStaffDetail = await request(
                `/appointments/${appointmentId}`,
                get(leo.cookie),
            );
            assert.equal(otherStaffDetail.status, 403);

            const update = await request<{ appointment: AppointmentItem }>(
                `/appointments/${appointmentId}`,
                jsonRequest("PATCH", { notes: "Updated by system test" }, owner.cookie),
            );
            assert.equal(update.status, 200);

            const inProgress = await request<{ appointment: AppointmentItem }>(
                `/appointments/${appointmentId}/status`,
                jsonRequest("PATCH", { status: "in_progress" }, ana.cookie),
            );
            assert.equal(inProgress.status, 200);
            assert.equal(inProgress.body.data.appointment.status, "in_progress");

            const otherStaffCreate = await request(
                "/appointments",
                jsonRequest("POST", {
                    staffId: leo.user.id,
                    serviceIds: [hairServiceId],
                    startAt: `${anchorDate} 12:00`,
                    clientRequestId: randomUUID(),
                }, ana.cookie),
            );
            assert.equal(otherStaffCreate.status, 403);

            const scopedList = await request<{ appointments: AppointmentItem[] }>(
                `/appointments?view=day&date=${anchorDate}&staffId=${anaMember.id}`,
                get(leo.cookie),
            );
            assert.equal(scopedList.status, 200);
            for (const item of scopedList.body.data.appointments) {
                assert.equal(item.staffId, leo.user.id);
            }

            const cancelled = await request(
                `/appointments/${appointmentId}/status`,
                jsonRequest("PATCH", { status: "cancelled" }, owner.cookie),
            );
            assert.equal(cancelled.status, 200);
        });

        await t.test("Clients page supports CRUD, history, and staff scoping", async () => {
            const client = createdClientIds[0]!;
            const search = await request<{ clients: Array<{ id: number }> }>(
                `/clients?q=${encodeURIComponent(`System Test Client ${suffix}`)}`,
                get(owner.cookie),
            );
            assert.equal(search.status, 200);
            assert.ok(search.body.data.clients.some((c) => c.id === client));

            const detail = await request<{ client: { id: number; name: string } }>(
                `/clients/${client}`,
                get(owner.cookie),
            );
            assert.equal(detail.status, 200);
            assert.equal(detail.body.data.client.id, client);

            const history = await request<{ visits: unknown[] }>(
                `/clients/${client}/history`,
                get(owner.cookie),
            );
            assert.equal(history.status, 200);
            assert.ok(Array.isArray(history.body.data.visits));

            const ownerPatch = await request<{ client: { notes: string } }>(
                `/clients/${client}`,
                jsonRequest("PATCH", { notes: `Owner note ${suffix}` }, owner.cookie),
            );
            assert.equal(ownerPatch.status, 200);

            const staffNotes = await request(
                `/clients/${client}`,
                jsonRequest("PATCH", { notes: `Staff note ${suffix}` }, ana.cookie),
            );
            assert.equal(staffNotes.status, 200);
            const staffRename = await request(
                `/clients/${client}`,
                jsonRequest("PATCH", { name: `Hacked ${suffix}` }, ana.cookie),
            );
            assert.equal(staffRename.status, 403);

            const unassignedDetail = await request(
                `/clients/${client}`,
                get(leo.cookie),
            );
            assert.equal(unassignedDetail.status, 403);

            const staffCreate = await request(
                "/clients",
                jsonRequest("POST", {
                    name: `Forbidden Client ${suffix}`,
                    phone: `0901${suffix}`,
                }, ana.cookie),
            );
            assert.equal(staffCreate.status, 403);
        });

        await t.test("Services and categories management is owner-only for writes", async () => {
            const categories = await request<{ categories: unknown[] }>(
                "/categories",
                get(owner.cookie),
            );
            assert.equal(categories.status, 200);
            assert.ok(categories.body.data.categories.length > 0);

            const servicesRead = await request<{ services: ServiceItem[] }>(
                "/services",
                get(ana.cookie),
            );
            assert.equal(servicesRead.status, 200);
            assert.ok(servicesRead.body.data.services.length > 0);

            const staffCategory = await request(
                "/categories",
                jsonRequest("POST", { name: `Forbidden ${suffix}` }, ana.cookie),
            );
            assert.equal(staffCategory.status, 403);

            const category = await request<{ category: { id: number; name: string } }>(
                "/categories",
                jsonRequest("POST", {
                    name: `System Category ${suffix}`,
                    sortOrder: 99,
                }, owner.cookie),
            );
            assert.equal(category.status, 201);
            const categoryId = category.body.data.category.id;
            createdCategoryIds.push(categoryId);

            const categoryPatch = await request(
                `/categories/${categoryId}`,
                jsonRequest("PATCH", { name: `System Category ${suffix} Updated` }, owner.cookie),
            );
            assert.equal(categoryPatch.status, 200);

            const staffService = await request(
                "/services",
                jsonRequest("POST", {
                    categoryId,
                    name: `Forbidden Service ${suffix}`,
                    price: 100,
                    durationMinutes: 30,
                }, ana.cookie),
            );
            assert.equal(staffService.status, 403);

            const service = await request<{ service: ServiceItem }>(
                "/services",
                jsonRequest("POST", {
                    categoryId,
                    name: `System Service ${suffix}`,
                    price: 425,
                    durationMinutes: 45,
                }, owner.cookie),
            );
            assert.equal(service.status, 201);
            const serviceId = service.body.data.service.id;
            createdServiceIds.push(serviceId);

            const servicePatch = await request<{ service: ServiceItem }>(
                `/services/${serviceId}`,
                jsonRequest("PATCH", { price: 450 }, owner.cookie),
            );
            assert.equal(servicePatch.status, 200);
            assert.equal(servicePatch.body.data.service.price, 450);

            const staffToggle = await request(
                `/services/${serviceId}/status`,
                jsonRequest("PATCH", { isActive: false }, ana.cookie),
            );
            assert.equal(staffToggle.status, 403);

            const deactivate = await request<{ service: ServiceItem }>(
                `/services/${serviceId}/status`,
                jsonRequest("PATCH", { isActive: false }, owner.cookie),
            );
            assert.equal(deactivate.status, 200);
            assert.equal(deactivate.body.data.service.isActive, false);

            const reactivate = await request<{ service: ServiceItem }>(
                `/services/${serviceId}/status`,
                jsonRequest("PATCH", { isActive: true }, owner.cookie),
            );
            assert.equal(reactivate.status, 200);
            assert.equal(reactivate.body.data.service.isActive, true);
        });

        await t.test("Staff page manages profiles, schedules, and services", async () => {
            const staffList = await request<{ staff: StaffMember[] }>(
                "/staff?includeInactive=true",
                get(owner.cookie),
            );
            assert.equal(staffList.status, 200);
            assert.ok(staffList.body.data.staff.length >= 4);

            const maskedList = await request<{ staff: StaffMember[] }>(
                "/staff",
                get(ana.cookie),
            );
            assert.equal(maskedList.status, 200);
            for (const member of maskedList.body.data.staff) {
                if (member.id !== ana.user.id) {
                    assert.equal(member.email, null);
                    assert.equal(member.phone, null);
                    assert.deepEqual(member.schedules, []);
                }
            }

            const staffCreateForbidden = await request(
                "/staff",
                jsonRequest("POST", {
                    name: `Forbidden Staff ${suffix}`,
                    email: `forbidden-${suffix}@example.com`,
                    password: "password123",
                }, ana.cookie),
            );
            assert.equal(staffCreateForbidden.status, 403);

            const created = await request<{ staffMember: StaffMember }>(
                "/staff",
                jsonRequest("POST", {
                    name: `System Staff ${suffix}`,
                    email: `system-${suffix}@example.com`,
                    phone: `0902${suffix}`,
                    password: "password123",
                    role: "staff",
                    colorHex: "#123456",
                }, owner.cookie),
            );
            assert.equal(created.status, 201);
            const memberId = created.body.data.staffMember.id;
            createdStaffIds.push(memberId);

            const patched = await request<{ staffMember: StaffMember }>(
                `/staff/${memberId}`,
                jsonRequest("PATCH", { name: `System Staff ${suffix} Updated` }, owner.cookie),
            );
            assert.equal(patched.status, 200);
            assert.equal(
                patched.body.data.staffMember.name,
                `System Staff ${suffix} Updated`,
            );

            const schedule = await request<{ staffMember: StaffMember }>(
                `/staff/${memberId}/schedule`,
                jsonRequest("PUT", {
                    schedules: [
                        {
                            dayOfWeek: 1,
                            startTime: "09:00",
                            endTime: "17:00",
                            isWorking: true,
                        },
                    ],
                }, owner.cookie),
            );
            assert.equal(schedule.status, 200);
            assert.equal(schedule.body.data.staffMember.schedules.length, 7);
            const monday = schedule.body.data.staffMember.schedules.find(
                (day) => day.dayOfWeek === 1,
            );
            assert.ok(monday);
            assert.equal(monday.startTime, "09:00");
            assert.equal(monday.endTime, "17:00");
            assert.equal(monday.isWorking, true);

            const assignments = await request<{ staffMember: StaffMember }>(
                `/staff/${memberId}/services`,
                jsonRequest("PUT", { serviceIds: createdServiceIds }, owner.cookie),
            );
            assert.equal(assignments.status, 200);
            assert.deepEqual(
                assignments.body.data.staffMember.serviceIds,
                createdServiceIds,
            );

            const staffPatchForbidden = await request(
                `/staff/${memberId}`,
                jsonRequest("PATCH", { name: "Nope" }, ana.cookie),
            );
            assert.equal(staffPatchForbidden.status, 403);

            const history = await request<{ appointments: unknown[] }>(
                `/staff/${anaMember.id}/appointments`,
                get(owner.cookie),
            );
            assert.equal(history.status, 200);
            assert.ok(Array.isArray(history.body.data.appointments));
        });

        await t.test("My Hours page uses the authenticated staff schedule", async () => {
            const me = await request<{ schedules: Array<{ isWorking: boolean }> }>(
                "/auth/me",
                get(ana.cookie),
            );
            assert.equal(me.status, 200);
            assert.equal(me.body.data.schedules.length, 7);
            assert.ok(me.body.data.schedules.some((day) => day.isWorking));
        });

        await t.test("Staff dashboard is scoped to the signed-in stylist", async () => {
            const response = await request<{
                anchorDate: string;
                stats: { todayAppointments: number; completedToday: number };
                todaySchedule: AppointmentItem[];
                upcomingClients: unknown[];
                personalPerformance: { topPersonalServices: unknown[] };
            }>(`/dashboard/staff?date=${anchorDate}`, get(ana.cookie));
            assert.equal(response.status, 200);
            assert.equal(response.body.data.anchorDate, anchorDate);
            assert.ok(Array.isArray(response.body.data.todaySchedule));
            for (const item of response.body.data.todaySchedule) {
                assert.equal(item.staffId, ana.user.id);
            }
            assert.ok(Array.isArray(response.body.data.upcomingClients));
            assert.ok(
                Array.isArray(
                    response.body.data.personalPerformance.topPersonalServices,
                ),
            );
        });

        await t.test("Sales page exposes summaries and payment/receipt flow", async () => {
            const summary = await request<{
                startDate: string;
                endDate: string;
                totalPaymentsReceived: number;
                appointmentCounts: { in_progress: number };
                byMethod: { cash: number; card: number; e_wallet: number };
            }>(
                `/sales/summary?startDate=${anchorDate}&endDate=${anchorDate}`,
                get(owner.cookie),
            );
            assert.equal(summary.status, 200);
            assert.equal(summary.body.data.startDate, anchorDate);
            assert.equal(summary.body.data.endDate, anchorDate);
            assert.ok(typeof summary.body.data.totalPaymentsReceived === "number");
            assert.ok(summary.body.data.byMethod);

            const forbiddenSummary = await request(
                "/sales/summary",
                get(ana.cookie),
            );
            assert.equal(forbiddenSummary.status, 403);

            const invalidRange = await request(
                `/sales/summary?startDate=${anchorDate}&endDate=2020-01-01`,
                get(owner.cookie),
            );
            assert.equal(invalidRange.status, 400);

            const daily = await request<{
                date: string;
                totalSales: number;
                appointmentCounts: { completed: number };
            }>(`/sales/daily?date=${anchorDate}`, get(owner.cookie));
            assert.equal(daily.status, 200);
            assert.equal(daily.body.data.date, anchorDate);

            const appointment = await request<{ appointment: AppointmentItem }>(
                "/appointments",
                jsonRequest("POST", {
                    clientId: createdClientIds[0],
                    staffId: anaMember.id,
                    serviceIds: [hairServiceId],
                    startAt: `${anchorDate} 11:00`,
                    clientRequestId: randomUUID(),
                }, owner.cookie),
            );
            assert.equal(appointment.status, 201);
            const appointmentId = appointment.body.data.appointment.id;
            createdAppointmentIds.push(appointmentId);

            const paymentRequestId = randomUUID();
            const otherStaffPayment = await request(
                `/appointments/${appointmentId}/payments`,
                jsonRequest("POST", {
                    method: "cash",
                    amount: 350,
                    clientRequestId: paymentRequestId,
                }, leo.cookie),
            );
            assert.equal(otherStaffPayment.status, 403);

            const payment = await request<{
                receipt: Receipt;
                deduplicated: boolean;
            }>(
                `/appointments/${appointmentId}/payments`,
                jsonRequest("POST", {
                    method: "cash",
                    amount: 350,
                    notes: "System test payment",
                    clientRequestId: paymentRequestId,
                }, ana.cookie),
            );
            assert.equal(payment.status, 201);
            const receipt = payment.body.data.receipt;
            assert.equal(payment.body.data.deduplicated, false);
            assert.ok(receipt.paymentId > 0);
            assert.match(receipt.receiptNumber, /^SE-\d{8}-\d{4}$/);
            assert.equal(receipt.amount, 350);
            assert.equal(receipt.staffId, ana.user.id);
            assert.ok(receipt.services.length > 0);

            const retry = await request<{ deduplicated: boolean }>(
                `/appointments/${appointmentId}/payments`,
                jsonRequest("POST", {
                    method: "cash",
                    amount: 350,
                    notes: "System test payment",
                    clientRequestId: paymentRequestId,
                }, ana.cookie),
            );
            assert.equal(retry.status, 200);
            assert.equal(retry.body.data.deduplicated, true);

            const ownerReceipt = await request<{ receipt: Receipt }>(
                `/payments/${receipt.paymentId}/receipt`,
                get(owner.cookie),
            );
            assert.equal(ownerReceipt.status, 200);
            const staffReceipt = await request<{ receipt: Receipt }>(
                `/payments/${receipt.paymentId}/receipt`,
                get(ana.cookie),
            );
            assert.equal(staffReceipt.status, 200);
            const otherReceipt = await request(
                `/payments/${receipt.paymentId}/receipt`,
                get(leo.cookie),
            );
            assert.equal(otherReceipt.status, 403);

            const cancelPaid = await request(
                `/appointments/${appointmentId}/status`,
                jsonRequest("PATCH", { status: "cancelled" }, owner.cookie),
            );
            assert.equal(cancelPaid.status, 400);
        });

        await t.test("Public services and booking pages complete a reservation", async () => {
            const catalog = await request<{
                salonName: string;
                categories: unknown[];
                services: ServiceItem[];
                stylists: Array<{
                    id: number;
                    serviceIds: number[];
                    email?: string;
                    phone?: string;
                }>;
            }>("/public/catalog");
            assert.equal(catalog.status, 200);
            assert.ok(catalog.body.data.salonName.length > 0);
            assert.ok(catalog.body.data.services.length > 0);
            assert.ok(catalog.body.data.stylists.length > 0);
            for (const stylist of catalog.body.data.stylists) {
                assert.equal(stylist.email, undefined);
                assert.equal(stylist.phone, undefined);
            }

            const stylist = catalog.body.data.stylists.find(
                (s) => s.serviceIds.includes(hairServiceId) && s.id === anaMember.id,
            ) ?? catalog.body.data.stylists[0]!;
            const serviceId = stylist.serviceIds[0] ?? hairServiceId;

            const availability = await request<{
                slots: Array<{ time: string }>;
            }>(
                `/public/availability?date=${anchorDate}&serviceIds=${serviceId}&staffId=${stylist.id}`,
            );
            assert.equal(availability.status, 200);
            assert.ok(availability.body.data.slots.length > 0);
            const slot = availability.body.data.slots[0]!.time;

            const invalidBooking = await request(
                "/public/bookings",
                jsonRequest("POST", {
                    name: `Public Guest ${suffix}`,
                    serviceIds: [serviceId],
                    startAt: `${anchorDate} ${slot}:00`,
                }),
            );
            assert.equal(invalidBooking.status, 400);

            const bookingPayload = {
                name: `Public Guest ${suffix}`,
                phone: `0903${suffix}`,
                email: "",
                notes: "System booking test",
                staffId: stylist.id,
                serviceIds: [serviceId],
                startAt: `${anchorDate} ${slot}:00`,
                clientRequestId: randomUUID(),
            };
            const booking = await request<{
                booking: {
                    bookingId: number;
                    referenceCode: string;
                    salonName: string;
                    customerName: string;
                    stylistName: string;
                    startAt: string;
                    totalPrice: number;
                    services: Array<{ name: string; price: number }>;
                };
                deduplicated: boolean;
            }>("/public/bookings", jsonRequest("POST", bookingPayload));
            assert.equal(booking.status, 201);
            createdAppointmentIds.push(booking.body.data.booking.bookingId);
            assert.match(booking.body.data.booking.referenceCode, /^BK-\d{5}$/);
            assert.equal(booking.body.data.booking.customerName, `Public Guest ${suffix}`);
            assert.equal(booking.body.data.booking.services.length, 1);
            assert.ok(booking.body.data.booking.totalPrice > 0);

            const retry = await request<{ deduplicated: boolean }>(
                "/public/bookings",
                jsonRequest("POST", bookingPayload),
            );
            assert.equal(retry.status, 200);
            assert.equal(retry.body.data.deduplicated, true);
        });
    } finally {
        if (createdAppointmentIds.length > 0) {
            const placeholders = createdAppointmentIds.map(() => "?").join(",");
            await pool.query(
                `DELETE FROM payments WHERE appointment_id IN (${placeholders})`,
                createdAppointmentIds,
            );
            await pool.query(
                `DELETE FROM appointments WHERE id IN (${placeholders})`,
                createdAppointmentIds,
            );
        }
        if (createdClientIds.length > 0) {
            await pool.query(
                `DELETE FROM clients WHERE id IN (${createdClientIds.map(() => "?").join(",")})`,
                createdClientIds,
            );
        }
        if (createdServiceIds.length > 0) {
            await pool.query(
                `DELETE FROM services WHERE id IN (${createdServiceIds.map(() => "?").join(",")})`,
                createdServiceIds,
            );
        }
        if (createdCategoryIds.length > 0) {
            await pool.query(
                `DELETE FROM service_categories WHERE id IN (${createdCategoryIds.map(() => "?").join(",")})`,
                createdCategoryIds,
            );
        }
        if (createdStaffIds.length > 0) {
            await pool.query(
                `DELETE FROM users WHERE id IN (${createdStaffIds.map(() => "?").join(",")})`,
                createdStaffIds,
            );
        }
        server.close();
    }
});
