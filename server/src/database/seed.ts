import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { closeDatabasePool, withTransaction } from "../config/database.ts";
import { ROLES } from "../constant/index.ts";
import { formatLocalDate } from "../helper/dateTime.ts";
import { hashPassword } from "../helper/password.ts";

interface IdRow extends RowDataPacket {
    id: number;
}

interface CountRow extends RowDataPacket {
    total: number;
}

const DEFAULT_PASS = "password123";

async function seed(): Promise<void> {
    const passwordHash = await hashPassword(DEFAULT_PASS);

    await withTransaction(async (conn) => {
        // 1. Users (Owner + 3 Stylists)
        const usersToSeed = [
            {
                name: "Maria Santos",
                email: "owner@salonease.local",
                phone: "09170000001",
                role: ROLES.OWNER,
                colorHex: "#0F766E",
            },
            {
                name: "Ana Cruz",
                email: "ana@salonease.local",
                phone: "09170000002",
                role: ROLES.STAFF,
                colorHex: "#E11D48",
            },
            {
                name: "Leo Reyes",
                email: "leo@salonease.local",
                phone: "09170000003",
                role: ROLES.STAFF,
                colorHex: "#2563EB",
            },
            {
                name: "Bea Garcia",
                email: "bea@salonease.local",
                phone: "09170000004",
                role: ROLES.STAFF,
                colorHex: "#9333EA",
            },
        ];

        const userIds = new Map<string, number>();

        for (const u of usersToSeed) {
            const [existing] = await conn.query<IdRow[]>(
                "SELECT id FROM users WHERE email = ? LIMIT 1",
                [u.email],
            );
            if (existing[0]) {
                userIds.set(u.email, existing[0].id);
            } else {
                const [res] = await conn.query<ResultSetHeader>(
                    `INSERT INTO users (name, phone, email, password_hash, role, color_hex)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [u.name, u.phone, u.email, passwordHash, u.role, u.colorHex],
                );
                userIds.set(u.email, res.insertId);
            }
        }

        // 2. Weekly schedules for every staff/owner (09:00-18:00 Mon-Sat; Bea Tue-Sun)
        for (const [email, staffId] of userIds.entries()) {
            const isBea = email === "bea@salonease.local";
            for (let day = 0; day <= 6; day++) {
                const isWorking = isBea ? day !== 1 : day !== 0;
                await conn.query(
                    `INSERT INTO staff_schedules (staff_id, day_of_week, start_time, end_time, is_working)
                     VALUES (?, ?, '09:00:00', '18:00:00', ?)
                     ON DUPLICATE KEY UPDATE
                        start_time = VALUES(start_time),
                        end_time = VALUES(end_time),
                        is_working = VALUES(is_working)`,
                    [staffId, day, isWorking ? 1 : 0],
                );
            }
        }

        // 3. Service Categories
        const categories = [
            { name: "Hair", sortOrder: 1 },
            { name: "Nails", sortOrder: 2 },
            { name: "Skin", sortOrder: 3 },
        ];
        const categoryIds = new Map<string, number>();

        for (const c of categories) {
            const [existing] = await conn.query<IdRow[]>(
                "SELECT id FROM service_categories WHERE name = ? LIMIT 1",
                [c.name],
            );
            if (existing[0]) {
                categoryIds.set(c.name, existing[0].id);
            } else {
                const [res] = await conn.query<ResultSetHeader>(
                    "INSERT INTO service_categories (name, sort_order) VALUES (?, ?)",
                    [c.name, c.sortOrder],
                );
                categoryIds.set(c.name, res.insertId);
            }
        }

        // 4. Services
        const servicesData = [
            { category: "Hair", name: "Women's Haircut", price: 350, duration: 45 },
            { category: "Hair", name: "Men's Haircut", price: 250, duration: 30 },
            { category: "Hair", name: "Hair Color & Gloss", price: 1800, duration: 90 },
            { category: "Hair", name: "Blowdry & Style", price: 300, duration: 30 },
            { category: "Nails", name: "Classic Manicure", price: 250, duration: 45 },
            { category: "Nails", name: "Gel Manicure", price: 650, duration: 60 },
            { category: "Nails", name: "Classic Pedicure", price: 300, duration: 45 },
            { category: "Skin", name: "Express Facial", price: 750, duration: 45 },
            { category: "Skin", name: "Eyebrow Shaping", price: 180, duration: 15 },
        ];

        const serviceIds = new Map<string, { id: number; price: number; duration: number }>();

        for (const s of servicesData) {
            const categoryId = categoryIds.get(s.category)!;
            const [existing] = await conn.query<IdRow[]>(
                "SELECT id FROM services WHERE category_id = ? AND name = ? LIMIT 1",
                [categoryId, s.name],
            );
            if (existing[0]) {
                serviceIds.set(s.name, {
                    id: existing[0].id,
                    price: s.price,
                    duration: s.duration,
                });
            } else {
                const [res] = await conn.query<ResultSetHeader>(
                    `INSERT INTO services (category_id, name, price, duration_minutes)
                     VALUES (?, ?, ?, ?)`,
                    [categoryId, s.name, s.price, s.duration],
                );
                serviceIds.set(s.name, {
                    id: res.insertId,
                    price: s.price,
                    duration: s.duration,
                });
            }
        }

        // 5. Assign services offered per staff member
        const assignments: Record<string, string[]> = {
            "owner@salonease.local": [
                "Women's Haircut",
                "Men's Haircut",
                "Hair Color & Gloss",
                "Blowdry & Style",
            ],
            "ana@salonease.local": [
                "Women's Haircut",
                "Hair Color & Gloss",
                "Blowdry & Style",
            ],
            "leo@salonease.local": [
                "Men's Haircut",
                "Women's Haircut",
                "Blowdry & Style",
            ],
            "bea@salonease.local": [
                "Classic Manicure",
                "Gel Manicure",
                "Classic Pedicure",
                "Express Facial",
                "Eyebrow Shaping",
            ],
        };

        for (const [email, names] of Object.entries(assignments)) {
            const staffId = userIds.get(email)!;
            for (const svcName of names) {
                const svc = serviceIds.get(svcName)!;
                await conn.query(
                    "INSERT IGNORE INTO staff_services (staff_id, service_id) VALUES (?, ?)",
                    [staffId, svc.id],
                );
            }
        }

        // 6. Clients
        const clientsData = [
            {
                name: "Carla Mendoza",
                phone: "09171234501",
                email: "carla@example.com",
                birthday: "1994-05-14",
                notes: "Sensitive scalp; uses 6N + 7G warm brown formula. Prefers Ana.",
            },
            {
                name: "Marco Villanueva",
                phone: "09171234502",
                email: null,
                birthday: "1991-09-03",
                notes: "Fade #2 on sides, scissors on top.",
            },
            {
                name: "Jasmine Lim",
                phone: "09171234503",
                email: "jasmine@example.com",
                birthday: "1997-11-22",
                notes: "Allergic to harsh acetone. Likes sheer nude gel polish.",
            },
        ];

        const clientIds = new Map<string, number>();
        for (const c of clientsData) {
            const [existing] = await conn.query<IdRow[]>(
                "SELECT id FROM clients WHERE phone = ? LIMIT 1",
                [c.phone],
            );
            if (existing[0]) {
                clientIds.set(c.phone, existing[0].id);
            } else {
                const [res] = await conn.query<ResultSetHeader>(
                    `INSERT INTO clients (name, phone, email, birthday, notes)
                     VALUES (?, ?, ?, ?, ?)`,
                    [c.name, c.phone, c.email, c.birthday, c.notes],
                );
                clientIds.set(c.phone, res.insertId);
            }
        }

        // 7. Initial sample appointments & payment (only when appointments table is empty)
        const [apptCountRows] = await conn.query<CountRow[]>(
            "SELECT COUNT(*) AS total FROM appointments",
        );
        if ((apptCountRows[0]?.total ?? 0) === 0) {
            const today = formatLocalDate(new Date());
            const dateCompact = today.replaceAll("-", "");
            const ownerId = userIds.get("owner@salonease.local")!;
            const anaId = userIds.get("ana@salonease.local")!;
            const leoId = userIds.get("leo@salonease.local")!;
            const beaId = userIds.get("bea@salonease.local")!;

            const carlaId = clientIds.get("09171234501")!;
            const marcoId = clientIds.get("09171234502")!;
            const jasmineId = clientIds.get("09171234503")!;

            const womensCut = serviceIds.get("Women's Haircut")!;
            const mensCut = serviceIds.get("Men's Haircut")!;
            const gelMani = serviceIds.get("Gel Manicure")!;

            // Completed & paid morning appointment
            const [appt1] = await conn.query<ResultSetHeader>(
                `INSERT INTO appointments
                    (client_id, staff_id, start_at, end_at, status, is_walk_in, notes, created_by)
                 VALUES (?, ?, ?, ?, 'completed', 0, 'Regular trim + warm brown touch-up', ?)`,
                [
                    carlaId,
                    anaId,
                    `${today} 09:30:00`,
                    `${today} 10:15:00`,
                    ownerId,
                ],
            );
            await conn.query(
                `INSERT INTO appointment_services
                    (appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    appt1.insertId,
                    womensCut.id,
                    "Women's Haircut",
                    womensCut.price,
                    womensCut.duration,
                ],
            );
            await conn.query(
                `INSERT INTO payments
                    (appointment_id, amount, method, receipt_number, paid_at, recorded_by)
                 VALUES (?, ?, 'cash', ?, ?, ?)`,
                [
                    appt1.insertId,
                    womensCut.price,
                    `SE-${dateCompact}-0001`,
                    `${today} 10:20:00`,
                    ownerId,
                ],
            );

            // Upcoming booked appointment for Leo
            const [appt2] = await conn.query<ResultSetHeader>(
                `INSERT INTO appointments
                    (client_id, staff_id, start_at, end_at, status, is_walk_in, notes, created_by)
                 VALUES (?, ?, ?, ?, 'booked', 0, NULL, ?)`,
                [
                    marcoId,
                    leoId,
                    `${today} 13:00:00`,
                    `${today} 13:30:00`,
                    ownerId,
                ],
            );
            await conn.query(
                `INSERT INTO appointment_services
                    (appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    appt2.insertId,
                    mensCut.id,
                    "Men's Haircut",
                    mensCut.price,
                    mensCut.duration,
                ],
            );

            // Walk-in booked appointment for Bea
            const [appt3] = await conn.query<ResultSetHeader>(
                `INSERT INTO appointments
                    (client_id, staff_id, start_at, end_at, status, is_walk_in, notes, created_by)
                 VALUES (?, ?, ?, ?, 'booked', 1, 'Walk-in gel manicure', ?)`,
                [
                    jasmineId,
                    beaId,
                    `${today} 14:30:00`,
                    `${today} 15:30:00`,
                    ownerId,
                ],
            );
            await conn.query(
                `INSERT INTO appointment_services
                    (appointment_id, service_id, service_name_snapshot, price_snapshot, duration_minutes_snapshot)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    appt3.insertId,
                    gelMani.id,
                    "Gel Manicure",
                    gelMani.price,
                    gelMani.duration,
                ],
            );
        }
    });

    console.log("Seed completed successfully.");
    console.log("Demo accounts (password: password123):");
    console.log("  Owner: owner@salonease.local");
    console.log("  Staff: ana@salonease.local | leo@salonease.local | bea@salonease.local");
}

seed()
    .catch((error: unknown) => {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await closeDatabasePool();
    });
