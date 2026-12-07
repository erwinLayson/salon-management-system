   # SalonEase Implementation Plan

   A practical engineering roadmap to build **SalonEase** from the current repository baseline (`client/` + `server/`) through Phase 1 (Core), Phase 2 (Growth), and Phase 3 (Advanced).

   ---

   ## 1. Current Project Baseline

   This plan builds directly on the files currently in the workspace:

   - **Frontend (`client/`):** React 19, Vite 8, TypeScript (`client/package.json`), currently containing the starter template (`client/src/App.tsx`, `client/src/main.tsx`, `client/vite.config.ts`).
   - **Backend (`server/`):** Node.js (`v24`), Express 5, `mysql2`, `zod`, `dotenv` (`server/package.json`), ESM module configuration (`"type": "module"`, `"module": "nodenext"` in `server/tsconfig.json`).
   - **Existing backend folders (`server/src/`):**
   - `config/database.ts` — Zod validation for `NODE_ENV`, `PORT` (`7000`), `DB_HOST`, `DB_PORT` (`3306`), `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_CONNECTION_LIMIT` (`10`)
   - `helper/getEnv.ts` — basic env lookup helper
   - Empty scaffolding ready for implementation: `constant/`, `controller/`, `model/`, `service/`, `types/`
   - **Environment:** `server/.env` configured for local MySQL (`127.0.0.1:3306`, DB `salonease_db`, API port `7000`).

   ---

   ## 2. Priority Matrix & Architectural Guardrails

   | Priority | Features | Build Phase |
   | --- | --- | --- |
   | **Must have** | Calendar (day/week, stylist colors, walk-in, anti-double-booking), Client records (search, notes, visit history), Services (categories, price, duration, deactivate), Payments & Daily sales + simple receipt | Phase 1 (Core) |
   | **Should have** | Staff schedules (Phase 1 baseline) + Reminders, Staff commissions, Weekly/monthly reports, Expenses, Retention filters, Exports | Phase 1 (schedules) -> Phase 2 (Growth) |
   | **Nice to have** | Online customer booking, Inventory alerts, Packages/vouchers, Loyalty & birthday promos, Before/after photos, Multi-branch, Ratings | Phase 3 (Advanced) |

   ### Core Design Rules (Applied from Day 1)

   1. **Under-60-second booking & walk-in flow:**
      - Keep booking to 3 steps in a single drawer/modal: **Who** (search or 1-tap inline new client / walk-in) -> **What** (tap service chips; duration & price sum automatically) -> **Who & When** (stylist + available slot, pre-filled when tapping a calendar cell).
      - Provide a persistent **`+ Walk-in`** shortcut that defaults to *right now* and lets busy staff complete entry in 2–3 taps.
   2. **Mobile-first ergonomics for standing staff:**
      - Minimum `44x44 px` touch targets, sticky action bars, bottom navigation on phones (`< 768px`), and `tel:` / numeric keyboards (`inputMode="tel"`, `inputMode="decimal"`) for phone lookups and payments.
      - Calendar adapts cleanly: **Day view with stylist tabs/filter on phones**, **multi-stylist column grid on tablets/desktop**, plus a clean **Week overview**.
   3. **Plain, non-technical wording + local-language readiness:**
      - Use everyday salon language (`Bookings`, `Walk-in`, `Didn't Show`, `Allergies & Formulas`, `Today's Sales`, `Cash / Card / E-Wallet`).
      - Store all UI copy in a lightweight locale dictionary (`src/i18n/en.ts`) from Phase 1 so adding local languages (e.g., Filipino/Tagalog or regional languages) requires adding a translation object instead of rewriting components.
   4. **Weak-internet resilience:**
      - Keep payloads small and query only needed date ranges.
      - Cache today's schedule, services, staff, and recent client list in the browser (TanStack Query persistence / IndexedDB) so staff can still view the day's calendar if Wi-Fi drops.
      - Include a client-generated `client_request_id` (UUID) on booking and payment submissions so retries on flaky connections never double-book or double-charge.
      - Configure PWA app-shell caching (`vite-plugin-pwa`) once Phase 1 stabilizes so static assets load reliably on spotty connections.

   ---

   ## 3. Target System Architecture

   ### Roadmap Flow

   ```mermaid
   flowchart LR
      M0["Optional Milestone 0: Clickable Phase 1 Prototype (UI Validation)"] --> P1["Phase 1: Core Salon Operations (Live API + MySQL)"]
      P1 --> P2["Phase 2: Growth (Reminders, Commissions, Reports, Expenses)"]
      P2 --> P3["Phase 3: Advanced (Online Booking, Inventory, Loyalty, Photos, Multi-Branch)"]
   ```

   ### Extending Existing Folder Structure

   Keep the current naming pattern in `server/src/` (`config/`, `constant/`, `controller/`, `helper/`, `model/`, `service/`, `types/`) and add the missing HTTP/DB layers cleanly:

   ```text
   salonease.v2/
   ├── .gitignore                        # Ignore .env, node_modules, dist, uploads
   ├── doc/
   │   └── IMPLEMENTATION_PLAN.md
   ├── client/
   │   ├── vite.config.ts                # Proxy /api -> http://localhost:7000
   │   └── src/
   │       ├── i18n/                     # Plain-language copy & locale dictionaries
   │       ├── lib/                      # API client, offline cache, request UUID helpers
   │       ├── components/               # Mobile nav shell, touch buttons, receipt modal
   │       ├── features/
   │       │   ├── auth/                 # Owner / Staff login & session guard
   │       │   ├── calendar/             # Day/Week views, walk-in, quick booking drawer
   │       │   ├── clients/              # Search by name/phone, notes, visit history
   │       │   ├── services/             # Categories, services, activate/deactivate
   │       │   ├── staff/                # Staff profiles, offered services, schedules
   │       │   └── sales/                # Checkout payment, simple receipt, daily summary
   │       └── routes/
   └── server/
      ├── .env                          # Local config (PORT=7000, MySQL salonease_db)
      └── src/
         ├── config/                   # database.ts (env + mysql2 pool + transactions)
         ├── constant/                 # Roles, appointment statuses, payment methods
         ├── middleware/               # Auth JWT verification, RBAC, Zod validation, errors
         ├── route/                    # Express routers (/api/auth, /appointments, etc.)
         ├── validator/                # Zod schemas for request payloads
         ├── controller/               # Thin HTTP handlers
         ├── service/                  # Double-booking guard, checkout, daily summaries
         ├── model/                    # Parameterized SQL queries (mysql2/promise)
         ├── helper/                   # Password hashing, JWT, receipt number, date utils
         ├── types/                    # Domain & API types
         ├── database/
         │   ├── migrations/           # Versioned SQL scripts (001_phase1_core.sql, ...)
         │   └── seeds/                # Initial owner account, sample categories/services
         └── app.ts & server.ts        # Express setup & graceful shutdown
   ```

   ---

   ## 4. Database Schema Plan (MySQL / MariaDB)

   Design Phase 1 tables cleanly so Phase 2 and Phase 3 add tables rather than rewriting existing ones.

   ### Phase 1 Core Tables

   1. **`users`**
      - `id`, `name`, `phone` (unique, nullable), `email` (unique, nullable), `password_hash`, `role` (`'owner' | 'staff'`), `color_hex` (calendar color), `is_active`, `created_at`, `updated_at`.
   2. **`staff_schedules`**
      - `id`, `staff_id` (FK -> `users.id`), `day_of_week` (`0–6`), `start_time`, `end_time`, `is_working`, unique `(staff_id, day_of_week)`.
   3. **`service_categories`**
      - `id`, `name` (Hair, Nails, Skin, etc.), `sort_order`, `is_active`.
   4. **`services`**
      - `id`, `category_id` (FK), `name`, `price` (`DECIMAL(10,2)`), `duration_minutes` (`INT`), `is_active`, `created_at`, `updated_at`.
      - Deactivating sets `is_active = 0` so historical appointments and receipts remain intact.
   5. **`staff_services`**
      - Composite PK `(staff_id, service_id)` linking stylists to the services they perform.
   6. **`clients`**
      - `id`, `name`, `phone`, `email`, `birthday` (`DATE`, nullable), `notes` (`TEXT` for allergies, preferences, color formulas), `created_at`, `updated_at`.
      - Indexes on `name` and `phone` for instant prefix/substring lookup.
   7. **`appointments`**
      - `id`, `client_id` (FK -> `clients.id`, nullable for quick unnamed walk-ins if needed), `staff_id` (FK -> `users.id`), `start_at` (`DATETIME`), `end_at` (`DATETIME`), `status` (`'booked' | 'completed' | 'cancelled' | 'no_show'`), `is_walk_in` (`TINYINT(1)`), `notes`, `client_request_id` (`CHAR(36)` unique nullable for offline retry safety), `created_by`, `created_at`, `updated_at`.
      - Index on `(staff_id, start_at, end_at)` for fast calendar queries and overlap checks.
   8. **`appointment_services`**
      - `id`, `appointment_id` (FK), `service_id` (FK), `service_name_snapshot`, `price_snapshot`, `duration_minutes_snapshot`.
      - Snapshotting price and duration guarantees past receipts and daily totals never change if catalog prices are edited later, while also allowing multiple services (e.g., Cut + Color) in one visit.
   9. **`payments`**
      - `id`, `appointment_id` (FK), `amount` (`DECIMAL(10,2)`), `method` (`'cash' | 'card' | 'e_wallet'`), `receipt_number` (unique, e.g., `SE-YYYYMMDD-0001`), `paid_at`, `recorded_by`, `client_request_id` (`CHAR(36)` unique nullable).

   ### Critical Rule: Double-Booking Prevention

   Inside a `mysql2` transaction (`withTransaction`):
   1. Lock the stylist's overlapping slot range (`SELECT id FROM appointments WHERE staff_id = ? AND status = 'booked' AND start_at < ? AND end_at > ? FOR UPDATE`).
   2. Note: Check `'booked'` (and optionally `'completed'` if editing historical time; `'cancelled'` and `'no_show'` free the slot automatically).
   3. Exclude the appointment's own `id` during edits/reschedules.
   4. Check whether the requested range fits within the stylist's `staff_schedules` for that weekday (return a clear conflict/warning; allow owner override only if explicitly confirmed for late walk-ins).
   5. Return HTTP `409 Conflict` with a plain message (for example: *"Ana already has a booking from 2:00 PM to 3:00 PM"*).

   ---

   ## 5. Step-by-Step Build Plan

   ### Optional Step 0: Clickable Prototype (2–3 Days)
   If you want feedback from a salon owner before wiring the full backend:
   - Build the Phase 1 screens in `client/` backed by typed mock data + `localStorage` persistence:
   - Day/Week Calendar with stylist color bands + `< 60s` Booking & Walk-in modal
   - Client Lookup + Notes + Visit History drawer
   - Services & Staff Schedule setup screen
   - Checkout payment modal + Simple Printable Receipt + Today's Sales Summary
   - Put it on a phone/tablet and time a real booking + walk-in with a salon owner to refine labels and button placement before finalizing API payloads.

   ---

   ### Phase 1: Core MVP (Weeks 1–4)

   #### Milestone 1.1 — Foundation & Database Setup (Days 1–3)
   - **Git hygiene:** Add root `.gitignore` and `server/.gitignore` so `server/.env`, `node_modules/`, and `dist/` stay untracked.
   - **Backend runtime & database pool:**
   - Install `tsx`, `typescript`, `cors`, `helmet`, `cookie-parser`, `bcrypt`, `jsonwebtoken` (and `@types/*`) in `server/`.
   - Add `"dev"`, `"build"`, `"start"`, `"typecheck"`, `"db:migrate"`, and `"db:seed"` scripts to `server/package.json`.
   - Extend `server/src/config/database.ts`: keep Zod `envSchema` (add `.int().min(1).max(65535)` guards on `PORT` and `DB_PORT`), export `pool` (`mysql2/promise`), `testDatabaseConnection()`, and `withTransaction()`.
   - Add `001_phase1_core.sql` migration runner and seed script (default owner login, sample service categories, sample services, sample stylists).
   - Create Express 5 app with `GET /api/health` checking DB ping.
   - **Frontend shell:**
   - Install `react-router-dom`, `tailwindcss` (`@tailwindcss/vite`), `lucide-react`, `@tanstack/react-query`.
   - Proxy `/api` in `client/vite.config.ts` to `http://localhost:7000` (matching `PORT=7000` in `server/.env`).
   - Build mobile-first shell (bottom tab bar on phones, compact sidebar on tablet/desktop, offline status indicator, plain-language labels).

   #### Milestone 1.2 — Access Control, Staff & Working Schedules (Days 4–6)
   - **Authentication:**
   - `POST /api/auth/login` (email/phone + password verified via `bcrypt`, signed JWT in `httpOnly` cookie), `POST /api/auth/logout`, `GET /api/auth/me`.
   - **Role enforcement (API + UI):**
   - **Owner:** full access to all calendars, all clients, services, staff management, payments, and daily sales summary.
   - **Staff:** scoped on the backend (`staff_id = req.user.id`) so staff only retrieve and manage their own schedule and appointments; owner-only routes (`services` write, `staff` management, salon-wide `daily summary`) return `403`.
   - **Staff management:**
   - Owner creates/edits/deactivates staff profiles, picks each stylist's calendar color, toggles which services they offer (`staff_services`), and sets weekly working days & hours (`staff_schedules`).

   #### Milestone 1.3 — Services & Clients (Days 7–10)
   - **Services & Categories (`owner` writes, all authenticated roles read):**
   - `GET/POST/PATCH /api/categories` and `GET/POST/PATCH /api/services`, plus `PATCH /api/services/:id/status` to deactivate/reactivate services cleanly.
   - **Clients:**
   - `GET /api/clients?q=...` (fast lookup matching `name` or `phone` starting from 1–2 characters).
   - `POST /api/clients` & `PATCH /api/clients/:id` (`name`, `phone`, `email`, `birthday`, `notes` for allergies/preferences/color formulas).
   - `GET /api/clients/:id/history` returning chronological visit history (date, services performed, stylist, status, payment amount).

   #### Milestone 1.4 — Calendar, Appointments & Walk-ins (Days 11–16)
   - **Appointment API (`server/`):**
   - `GET /api/appointments?view=day|week&date=YYYY-MM-DD&staffId=...` (automatically forces `staffId = req.user.id` when caller role is `staff`).
   - `POST /api/appointments` — creates booked or walk-in (`is_walk_in = true`) appointment with `appointment_services` inside a transaction with double-booking check + `client_request_id` idempotency.
   - `PATCH /api/appointments/:id` — edit services, notes, or reschedule time/stylist (re-runs transactional overlap check).
   - `PATCH /api/appointments/:id/status` — transition between `booked`, `completed`, `cancelled`, `no_show`.
   - **Calendar UI (`client/`):**
   - **Day view:** stylist color-coded time grid on tablet/desktop; stylist switcher pills + clear chronological blocks on phones.
   - **Week view:** 7-day compact summary/column view color-coded by stylist, clicking any day drills into Day view.
   - **Fast booking drawer (`< 60s`):** pre-fills tapped time & stylist, supports instant client search OR inline "+ Quick New Client", auto-filters stylists who perform selected services and highlights free slots.
   - **Walk-in shortcut:** 1-tap `+ Walk-in` button defaults to current time and flags walk-in badges on calendar cards.

   #### Milestone 1.5 — Sales, Payments, Receipts & Daily Summary (Days 17–20)
   - **Payment & Receipt API:**
   - `POST /api/appointments/:id/payments` — records `cash`, `card`, or `e_wallet` payment inside a DB transaction, generates sequential `receipt_number`, marks appointment `completed`, and returns printable receipt payload.
   - `GET /api/sales/daily?date=YYYY-MM-DD` (Owner-only) — returns gross total, transaction count, totals by payment method (`cash`, `card`, `e_wallet`), and appointment status breakdown (`completed`, `cancelled`, `no_show`, walk-in count).
   - **Sales UI:**
   - 1-tap **Pay** action right on the appointment detail card (pre-filled with total from selected services).
   - **Simple Receipt View:** clean salon name, receipt #, date/time, client, stylist, itemized services, total, payment method, with `Print` (`@media print` thermal/A4 friendly CSS) and `Copy / Share Receipt` text button for messaging apps.
   - **Today's Sales Screen (Owner):** clear big-number cards (`Total Sales`, `Cash`, `Card`, `E-Wallet`) + list of paid visits for quick end-of-day cash drawer reconciliation.

   #### Milestone 1.6 — Phase 1 Verification & Weak-Internet Hardening (Days 21–24)
   - Cache read queries (`appointments`, `clients`, `services`, `staff`) and persist to browser storage with clear "Offline mode" indicator + retry queue for offline-safe actions.
   - End-to-end checks on mobile (`375px`), tablet (`768px`), and desktop (`1280px`):
   - Complete a new booking and a walk-in in under 60 seconds.
   - Attempt a conflicting overlap as two requests -> confirm `409` blocks double-booking.
   - Log in as `staff` -> confirm other stylists' schedules and owner daily sales totals are inaccessible.

   ---

   ### Phase 2: Growth (Weeks 5–7)

   Build incrementally after salon owners validate Phase 1 in daily use:

   1. **SMS / Message Reminders (Reduce No-Shows):**
      - Add `reminder_logs` table (`id`, `appointment_id`, `channel`, `sent_at`, `status`).
      - Ship **Phase 2A first (zero cost, works on weak internet):** 1-tap **"Send Reminder"** button on upcoming appointments opening pre-filled WhatsApp / Viber / native SMS messages.
      - Ship **Phase 2B (automated):** scheduled daily job sending SMS reminders (via pluggable provider adapter such as Semaphore / Twilio) 24h or morning-of appointment.
   2. **Staff Commission & Earnings Tracking:**
      - Add `default_commission_rate` on `users` (and optional override on `staff_services`) + `commission_entries` written at payment time.
      - Owner sees full staff earnings report by date range; staff sees only their own **"My Earnings"** tab.
   3. **Expenses Tracking:**
      - Add `expenses` table (`id`, `category`, `description`, `amount`, `expense_date`, `recorded_by`).
      - Simple "Log Expense" form paired with daily/monthly net summary (`Gross Sales - Expenses - Commissions`).
   4. **Weekly & Monthly Reports + Client Filters:**
      - Endpoints for top services (by count & revenue), busiest days/hours, revenue trends, and no-show metrics.
      - Client search filters: *"Haven't visited in 60+ days"*, *"Birthday this month"*, *"Frequent visitors"* with 1-tap rebook/message links.
   5. **Export Reports to Excel & PDF:**
      - `.xlsx` export (via `exceljs`) for daily sales, monthly summary, staff commissions, and expenses; clean print-to-PDF layout for owner summary sheets.

   ---

   ### Phase 3: Advanced & Scale (Weeks 8+)

   Implement modularly once Phase 1 & 2 are stable in production:

   1. **Public Online Booking Page:**
      - Customer-facing mobile flow (`/book`) exposing only public service catalog, available slots (reusing Phase 1 overlap + schedule logic), and phone/name capture with rate limiting and optional manual confirmation toggle.
   2. **Product Inventory & Low-Stock Alerts:**
      - `products` and `inventory_movements` tables, retail items addable during checkout, and owner dashboard banner when `stock_qty <= low_stock_threshold`.
   3. **Packages, Memberships & Gift Vouchers:**
      - Prepaid service bundles/balances (`client_packages`, `gift_vouchers`) selectable as a payment/redemption option during appointment checkout.
   4. **Loyalty Points & Birthday Promotions:**
      - `loyalty_transactions` earning points per completed payment, redeemable discount rules, and automated birthday promo badge on client cards.
   5. **Before & After Client Photos:**
      - Client-side image compression (resize & WebP/JPEG compression before upload to protect weak internet connections), linked to `appointments`/`clients` via `client_photos` metadata + disk/object storage.
   6. **Multi-Branch Support:**
      - Introduce `branches` table and `branch_id` scoping across staff, schedules, appointments, payments, expenses, and inventory; owner gets branch selector + cross-branch summary.
   7. **Customer Feedback & Ratings:**
      - Optional short link generated on receipts (`1–5` stars + optional note) stored in `feedback`, visible privately to the owner per stylist/service.

   ---

   ## 6. Verification Strategy Across Phases

   - **API & Business Logic Tests:** Integration tests covering transactional double-booking prevention, RBAC isolation (`owner` vs `staff`), inactive service handling on historical receipts, and payment-to-daily-summary totals.
   - **UI & Mobile Checks:** Responsive testing at `375px` (phone), `768px` (tablet), and `1280px` (desktop), plus offline/throttled network testing (`Slow 3G` / `Offline` in browser DevTools).
   - **Usability Benchmark:** Verify a first-time user can create a booking or walk-in in under 60 seconds and record a payment + print/share receipt in under 30 seconds.
