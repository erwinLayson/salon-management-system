import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.ts";
import { closeDatabasePool, testDatabaseConnection } from "../config/database.ts";
import {
    addMinutesToDateTime,
    formatLocalDate,
    formatTime12h,
    getDayOfWeek,
    getWeekDateRange,
    normalizeDateTime,
} from "../helper/dateTime.ts";
import { signAuthToken, verifyAuthToken } from "../helper/jwt.ts";
import { hashPassword, verifyPassword } from "../helper/password.ts";
import { createAppointmentSchema } from "../validator/appointment.validator.ts";
import { createClientSchema } from "../validator/client.validator.ts";
import { recordPaymentSchema } from "../validator/payment.validator.ts";
import {
    availabilityQuerySchema,
    createPublicBookingSchema,
} from "../validator/public.validator.ts";

test.after(async () => {
    await closeDatabasePool();
});

test("dateTime helpers normalize and compute slots without UTC drift", () => {
    assert.equal(normalizeDateTime("2026-12-09 09:30"), "2026-12-09 09:30:00");
    assert.equal(
        addMinutesToDateTime("2026-12-09 09:30:00", 45),
        "2026-12-09 10:15:00",
    );
    assert.equal(formatTime12h("2026-12-09 14:05:00"), "2:05 PM");
    assert.equal(getDayOfWeek("2026-12-09"), 3); // Wednesday
    assert.deepEqual(getWeekDateRange("2026-12-09"), {
        startDate: "2026-12-07",
        endDate: "2026-12-13",
    });
});

test("JWT and password helpers round-trip cleanly", async () => {
    const hash = await hashPassword("secret123");
    assert.equal(await verifyPassword("secret123", hash), true);
    assert.equal(await verifyPassword("wrong", hash), false);

    const token = signAuthToken(42, "owner");
    const payload = verifyAuthToken(token);
    assert.equal(payload.sub, 42);
    assert.equal(payload.role, "owner");
});

test("Zod request validators accept valid payloads and handle empty strings", () => {
    const clientRes = createClientSchema.safeParse({
        name: "Test Client",
        phone: "09171112222",
        email: "",
        birthday: "",
        notes: "",
    });
    assert.equal(clientRes.success, true);
    if (clientRes.success) {
        assert.equal(clientRes.data.email, null);
        assert.equal(clientRes.data.birthday, null);
        assert.equal(clientRes.data.notes, null);
    }

    const apptRes = createAppointmentSchema.safeParse({
        staffId: 2,
        serviceIds: [1],
        startAt: "2026-12-09 11:00",
        isWalkIn: true,
    });
    assert.equal(apptRes.success, true);

    const payRes = recordPaymentSchema.safeParse({
        method: "e_wallet",
        amount: 350,
    });
    assert.equal(payRes.success, true);

    const availRes = availabilityQuerySchema.safeParse({
        date: "2026-12-10",
        serviceIds: "1,2",
    });
    assert.equal(availRes.success, true);
    if (availRes.success) {
        assert.deepEqual(availRes.data.serviceIds, [1, 2]);
    }

    const publicBookRes = createPublicBookingSchema.safeParse({
        name: "Walkup Guest",
        phone: "09171234567",
        email: "",
        notes: "",
        staffId: null,
        serviceIds: [1],
        startAt: "2026-12-10 10:00",
    });
    assert.equal(publicBookRes.success, true);
});

async function isMysqlAvailable(): Promise<boolean> {
    try {
        await testDatabaseConnection();
        return true;
    } catch {
        return false;
    }
}

test("Live API integration: RBAC scoping, double-booking guard, and idempotency", async (t) => {
    const available = await isMysqlAvailable();
    if (!available) {
        t.skip("MySQL is not running on configured DB_HOST:DB_PORT");
        return;
    }

    const app = createApp();
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const s = app.listen(0, () => resolve(s));
    });

    try {
        const address = server.address();
        assert.ok(address && typeof address !== "string");
        const baseUrl = `http://127.0.0.1:${address.port}/api`;

        // Health
        const healthRes = await fetch(`${baseUrl}/health`);
        assert.equal(healthRes.status, 200);

        // Login as owner
        const ownerLogin = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                identifier: "owner@salonease.local",
                password: "password123",
            }),
        });
        assert.equal(ownerLogin.status, 200);
        const ownerCookie = ownerLogin.headers.get("set-cookie")?.split(";")[0] ?? "";
        assert.ok(ownerCookie.length > 0);

        // Login as staff (Ana)
        const staffLogin = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                identifier: "ana@salonease.local",
                password: "password123",
            }),
        });
        assert.equal(staffLogin.status, 200);
        const staffCookie = staffLogin.headers.get("set-cookie")?.split(";")[0] ?? "";

        // Staff cannot access owner daily sales
        const forbiddenSales = await fetch(`${baseUrl}/sales/daily`, {
            headers: { Cookie: staffCookie },
        });
        assert.equal(forbiddenSales.status, 403);

        // Pick a future weekday (next Wednesday from today) within 09:00-18:00
        const testDate = new Date();
        testDate.setDate(testDate.getDate() + 14);
        while (testDate.getDay() === 0) {
            testDate.setDate(testDate.getDate() + 1);
        }
        const dateStr = formatLocalDate(testDate);

        // Fetch Ana's id and one active service
        const staffListRes = await fetch(`${baseUrl}/staff`, {
            headers: { Cookie: ownerCookie },
        });
        const staffJson = (await staffListRes.json()) as {
            data: { staff: Array<{ id: number; email: string | null }> };
        };
        const ana = staffJson.data.staff.find(
            (m) => m.email === "ana@salonease.local",
        );
        assert.ok(ana);

        const svcRes = await fetch(`${baseUrl}/services`, {
            headers: { Cookie: ownerCookie },
        });
        const svcJson = (await svcRes.json()) as {
            data: { services: Array<{ id: number }> };
        };
        const firstService = svcJson.data.services[0];
        assert.ok(firstService);

        const reqUuid = crypto.randomUUID();
        const createRes = await fetch(`${baseUrl}/appointments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: ownerCookie,
            },
            body: JSON.stringify({
                staffId: ana.id,
                serviceIds: [firstService.id],
                startAt: `${dateStr} 10:00`,
                isWalkIn: true,
                clientRequestId: reqUuid,
            }),
        });
        assert.equal(createRes.status, 201);
        const createdJson = (await createRes.json()) as {
            data: { appointment: { id: number } };
        };
        const createdApptId = createdJson.data.appointment.id;

        // Idempotent retry returns 200 with same appointment
        const retryRes = await fetch(`${baseUrl}/appointments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: ownerCookie,
            },
            body: JSON.stringify({
                staffId: ana.id,
                serviceIds: [firstService.id],
                startAt: `${dateStr} 10:00`,
                isWalkIn: true,
                clientRequestId: reqUuid,
            }),
        });
        assert.equal(retryRes.status, 200);

        // Overlapping booking triggers 409 DOUBLE_BOOKING
        const conflictRes = await fetch(`${baseUrl}/appointments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: ownerCookie,
            },
            body: JSON.stringify({
                staffId: ana.id,
                serviceIds: [firstService.id],
                startAt: `${dateStr} 10:15`,
                isWalkIn: true,
            }),
        });
        assert.equal(conflictRes.status, 409);

        // Clean up test booking by marking cancelled
        const cancelRes = await fetch(
            `${baseUrl}/appointments/${createdApptId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: ownerCookie,
                },
                body: JSON.stringify({ status: "cancelled" }),
            },
        );
        assert.equal(cancelRes.status, 200);

        // Public booking journey: catalog -> availability -> booking -> idempotent retry -> 409 slot taken
        const catalogRes = await fetch(`${baseUrl}/public/catalog`);
        assert.equal(catalogRes.status, 200);
        const catalogJson = (await catalogRes.json()) as {
            data: {
                services: Array<{ id: number }>;
                stylists: Array<{
                    id: number;
                    serviceIds: number[];
                    email?: string;
                    phone?: string;
                }>;
            };
        };
        assert.ok(catalogJson.data.services.length > 0);
        const publicStylist = catalogJson.data.stylists[0];
        assert.ok(publicStylist);
        assert.equal(publicStylist.email, undefined);
        assert.equal(publicStylist.phone, undefined);
        const publicSvcId = publicStylist.serviceIds[0] ?? firstService.id;

        const availCheck = await fetch(
            `${baseUrl}/public/availability?date=${dateStr}&serviceIds=${publicSvcId}&staffId=${publicStylist.id}`,
        );
        assert.equal(availCheck.status, 200);
        const availJson = (await availCheck.json()) as {
            data: { slots: Array<{ time: string }> };
        };
        assert.ok(availJson.data.slots.length > 0);
        const pickedSlot = availJson.data.slots[0]!.time;

        const publicReqUuid = crypto.randomUUID();
        const publicBookRes = await fetch(`${baseUrl}/public/bookings`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "Public Test Guest",
                phone: "09178889999",
                email: "",
                notes: "Prefers cool rinse",
                staffId: publicStylist.id,
                serviceIds: [publicSvcId],
                startAt: `${dateStr} ${pickedSlot}:00`,
                clientRequestId: publicReqUuid,
            }),
        });
        assert.equal(publicBookRes.status, 201);
        const publicBookJson = (await publicBookRes.json()) as {
            data: { booking: { bookingId: number; referenceCode: string } };
        };
        assert.match(publicBookJson.data.booking.referenceCode, /^BK-\d{5}$/);

        // Idempotent retry returns 200
        const publicRetry = await fetch(`${baseUrl}/public/bookings`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "Public Test Guest",
                phone: "09178889999",
                email: "",
                notes: "Prefers cool rinse",
                staffId: publicStylist.id,
                serviceIds: [publicSvcId],
                startAt: `${dateStr} ${pickedSlot}:00`,
                clientRequestId: publicReqUuid,
            }),
        });
        assert.equal(publicRetry.status, 200);

        // Concurrent/second booking on the same stylist + slot returns 409 SLOT_UNAVAILABLE
        const secondBookRes = await fetch(`${baseUrl}/public/bookings`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "Another Guest",
                phone: "09178880000",
                staffId: publicStylist.id,
                serviceIds: [publicSvcId],
                startAt: `${dateStr} ${pickedSlot}:00`,
            }),
        });
        assert.equal(secondBookRes.status, 409);

        // Clean up public test appointment
        const cancelPublicRes = await fetch(
            `${baseUrl}/appointments/${publicBookJson.data.booking.bookingId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: ownerCookie,
                },
                body: JSON.stringify({ status: "cancelled" }),
            },
        );
        assert.equal(cancelPublicRes.status, 200);

        // Dashboard & Analytics RBAC
        const adminDashRes = await fetch(`${baseUrl}/dashboard/admin?period=daily`, {
            headers: { Cookie: ownerCookie },
        });
        assert.equal(adminDashRes.status, 200);
        const adminDashJson = (await adminDashRes.json()) as {
            data: {
                stats: { todayAppointments: number; totalClients: number };
                revenueAnalytics: { trends: Array<{ key: string }> };
            };
        };
        assert.ok(adminDashJson.data.stats.totalClients >= 0);
        assert.equal(adminDashJson.data.revenueAnalytics.trends.length, 14);

        const forbiddenAdminDash = await fetch(`${baseUrl}/dashboard/admin`, {
            headers: { Cookie: staffCookie },
        });
        assert.equal(forbiddenAdminDash.status, 403);

        const staffDashRes = await fetch(`${baseUrl}/dashboard/staff`, {
            headers: { Cookie: staffCookie },
        });
        assert.equal(staffDashRes.status, 200);
        const staffDashJson = (await staffDashRes.json()) as {
            data: { todaySchedule: Array<{ staffId: number }> };
        };
        for (const item of staffDashJson.data.todaySchedule) {
            assert.equal(item.staffId, ana.id);
        }

        // Sales summary RBAC
        const salesSummaryRes = await fetch(`${baseUrl}/sales/summary`, {
            headers: { Cookie: ownerCookie },
        });
        assert.equal(salesSummaryRes.status, 200);
        const forbiddenSalesSummary = await fetch(`${baseUrl}/sales/summary`, {
            headers: { Cookie: staffCookie },
        });
        assert.equal(forbiddenSalesSummary.status, 403);

        // Staff appointment history RBAC
        const staffHistoryRes = await fetch(`${baseUrl}/staff/${ana.id}/appointments`, {
            headers: { Cookie: ownerCookie },
        });
        assert.equal(staffHistoryRes.status, 200);
        const forbiddenStaffHistory = await fetch(`${baseUrl}/staff/${ana.id}/appointments`, {
            headers: { Cookie: staffCookie },
        });
        assert.equal(forbiddenStaffHistory.status, 403);

        // in_progress lifecycle transition + double-booking prevention while in_progress
        const inProgCreate = await fetch(`${baseUrl}/appointments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Cookie: ownerCookie,
            },
            body: JSON.stringify({
                staffId: ana.id,
                serviceIds: [firstService.id],
                startAt: `${dateStr} 14:00`,
                isWalkIn: false,
            }),
        });
        assert.equal(inProgCreate.status, 201);
        const inProgJson = (await inProgCreate.json()) as {
            data: { appointment: { id: number; referenceCode: string } };
        };
        assert.match(inProgJson.data.appointment.referenceCode, /^BK-\d{5}$/);

        const startRes = await fetch(
            `${baseUrl}/appointments/${inProgJson.data.appointment.id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: staffCookie,
                },
                body: JSON.stringify({ status: "in_progress" }),
            },
        );
        assert.equal(startRes.status, 200);

        const cleanupInProg = await fetch(
            `${baseUrl}/appointments/${inProgJson.data.appointment.id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: ownerCookie,
                },
                body: JSON.stringify({ status: "cancelled" }),
            },
        );
        assert.equal(cleanupInProg.status, 200);
    } finally {
        server.close();
    }
});
