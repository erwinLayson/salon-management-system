# SalonEase Backend (`server/`)

Express + TypeScript + MySQL2 REST API implementing MVC + Service + Repository architecture.

## Scripts

- `pnpm run dev` — Run development server with hot reload (`tsx watch src/server.ts`)
- `pnpm run build` — Compile TypeScript to `dist/`
- `pnpm run start` — Run compiled JavaScript server (`node dist/server.js`)
- `pnpm run typecheck` — Run strict TypeScript typecheck
- `pnpm run lint` — Run ESLint across `src/`
- `pnpm run format` — Format TypeScript files with Prettier
- `pnpm run db:migrate` — Apply pending `dbmate` SQL migrations
- `pnpm run db:rollback` — Roll back the latest migration
- `pnpm run db:status` — Inspect migration status
- `pnpm run db:new <name>` — Create a new timestamped migration file
- `pnpm run db:seed` — Execute idempotent SQL seed scripts in `src/database/seeds/`

## Environment Variables

Copy `.env.example` to `.env` and configure your local MySQL credentials and `JWT_SECRET` (minimum 32 characters).

## Folder Structure

```text
src/
├── config/         # Zod-validated environment config & MySQL2 connection pool
├── database/       # dbmate SQL migrations and seed runner
├── middlewares/    # Authentication, RBAC authorization, validation, error handling
├── modules/        # Domain modules (routes, controllers, services, repositories)
├── types/          # Shared TypeScript definitions
└── utils/          # AppError and uniform API response helpers
```
