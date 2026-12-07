# SalonEase Architecture & Development Conventions

## 1. Repository Layout

```text
salonease.v2/
├── client/          # Feature-based React + TypeScript frontend
├── server/          # MVC + Service + Repository Express + TypeScript API
├── docs/            # Architecture and convention docs
└── README.md
```

## 2. Backend Architecture (`server/`)

Backend code follows a strict layered flow:

`Routes -> Middlewares -> Controllers -> Services -> Repositories -> MySQL`

- **Routes (`*.routes.ts`):** Define REST endpoints and attach `authenticate`, `authorize`, and `validateRequest` middlewares.
- **Controllers (`*.controller.ts`):** Extract request inputs, invoke service methods, and send uniform HTTP responses via `sendSuccess`.
- **Services (`*.service.ts`):** Contain business rules, conflict detection, commission calculations, and atomic `withTransaction(...)` coordination.
- **Repositories (`*.repository.ts`):** Execute native SQL parameterized queries (`?` placeholders) using `mysql2/promise`. No SQL queries live inside controllers or services.
- **Middlewares (`src/middlewares/`):** Handle JWT authentication, RBAC authorization, Zod request validation, 404 routing, and centralized error normalization.

## 3. REST API Conventions

### Standard Success Envelope

```json
{
  "success": true,
  "message": "Descriptive summary",
  "data": {},
  "meta": {}
}
```

### Standard Error Envelope

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": [{ "field": "email", "message": "Invalid email address" }]
}
```

### HTTP Status Codes

- `200` OK — Successful read or update
- `201` Created — Resource created
- `400` Bad Request — Validation or malformed input
- `401` Unauthorized — Missing/invalid authentication
- `403` Forbidden — Insufficient role permissions
- `404` Not Found — Resource or route does not exist
- `409` Conflict — Unique constraint or appointment overlap conflict
- `500` Internal Server Error — Unexpected runtime failure

## 4. Database & Migration Conventions

- **Tooling:** `dbmate` SQL migrations stored in `server/src/database/migrations/`.
- **Naming:**
  - Tables: `snake_case`, plural (`roles`, `users`, `employees`, `appointments`)
  - Columns: `snake_case` (`display_name`, `created_at`, `updated_at`)
  - Primary keys: `id INT UNSIGNED NOT NULL AUTO_INCREMENT`
  - Constraints & indexes: `fk_<table>_<ref>`, `uq_<table>_<col>`, `idx_<table>_<col>`
  - Storage engine & charset: `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
- **Timestamps:** `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` and `updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`.
- **Rule:** Every schema change must be introduced via a new timestamped SQL migration file (`pnpm run db:new <name>`), with both `-- migrate:up` and `-- migrate:down` blocks.

## 5. Frontend Architecture (`client/`)

- Feature modules live in `src/features/<domain>/` with `components/`, `pages/`, `services/`, and `types/`.
- Shared API client (`src/lib/axios.ts`) sends credentials (`withCredentials: true`) for HttpOnly cookie authentication.
- Server state is cached and synchronized via TanStack Query (`src/lib/query-client.ts`).
- Forms use React Hook Form + Zod + `@hookform/resolvers`.
