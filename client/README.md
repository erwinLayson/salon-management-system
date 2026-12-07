# SalonEase Frontend (`client/`)

React + TypeScript + Vite + Tailwind CSS client for SalonEase.

## Scripts

- `pnpm run dev` — Start Vite development server (`http://localhost:5173`)
- `pnpm run build` — Typecheck (`tsc -b`) and build production bundle
- `pnpm run lint` — Run ESLint across `src`
- `pnpm run preview` — Preview production bundle locally

## Environment Variables

Copy `.env.example` to `.env`:

- `VITE_API_BASE_URL` — API base path (`/api` in development via Vite proxy)
- `VITE_DEV_PROXY_TARGET` — Backend server origin for Vite dev proxy (`http://localhost:5000`)

## Folder Structure

```text
src/
├── assets/         # Static assets
├── components/
│   ├── layouts/    # Shell layouts (AppLayout)
│   ├── shared/     # Cross-feature UI indicators
│   └── ui/         # Reusable design primitives (Button, Card, Badge)
├── contexts/       # React contexts (e.g., AuthContext)
├── features/       # Feature-scoped modules (auth, employees, customers, etc.)
├── hooks/          # Shared custom hooks
├── lib/            # Axios and TanStack Query configuration
├── routes/         # Application route definitions
├── types/          # Shared API and domain TypeScript types
└── utils/          # Client utility functions
```
