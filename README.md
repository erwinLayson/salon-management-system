# SalonEase

Web-based Salon Management System designed for small, independent salons (1–5 employees).

## Tech Stack

- **Frontend (`client/`):** React, TypeScript, Vite, Tailwind CSS, Axios, React Router DOM, TanStack Query, React Hook Form, Zod, Lucide React, Recharts, React Hot Toast
- **Backend (`server/`):** Node.js, Express, TypeScript, MySQL2 (`mysql2/promise`), bcrypt, JWT, Zod, Helmet, CORS, Cookie Parser, Rate Limit, Morgan, Multer, Compression
- **Database:** MySQL / MariaDB with `dbmate` SQL migrations

## Quick Start

### 1. Database Setup

Ensure your local MySQL server (e.g., XAMPP / MySQL Server / Laragon) is running on port `3306`, then configure `server/.env` from `server/.env.example`:

```bash
cd server
cp .env.example .env
pnpm install
pnpm run db:migrate
pnpm run db:seed
```

### 2. Backend (`server/`)

```bash
cd server
pnpm run dev
```

API listens on `http://localhost:5000` (health check: `GET /api/health`).

### 3. Frontend (`client/`)

```bash
cd client
cp .env.example .env
pnpm install
pnpm run dev
```

Frontend listens on `http://localhost:5173` and proxies `/api` requests to the backend.

## Documentation

- [Architecture & Conventions](docs/ARCHITECTURE.md)
- [Backend Documentation](server/README.md)
- [Frontend Documentation](client/README.md)
