# Cinem frontend

The frontend is the React 19/Vite 8 single-page application for customer
booking, administrator operations, and staff workflows. It uses plain CSS and
the repository's API services; there is no Tailwind layer.

## Source structure

```
src/
├── api/          # Axios clients, JWT refresh, and admin-session HTTP wiring
├── assets/       # Images and static assets
├── components/   # Reusable UI grouped by domain
├── context/      # Auth context and context singleton wiring
├── hooks/        # useAuth, useCinemBot, useQuery, useToast
├── pages/        # auth, customer, admin, and staff route pages
├── routes/       # React Router tree and role guards
├── services/     # Domain API clients and isolated test doubles
├── styles/       # Global and feature CSS
├── test/         # Vitest tests
└── utils/        # Formatting, schedule, pricing, room, and validation helpers
```

## Runtime routes

- Customer: `/`, `/movies`, `/movies/:id`, `/booking/:showtimeId`,
  `/booking/:showtimeId/fnb`, `/my-tickets`, and `/member`.
- Authentication: `/auth/login`, `/auth/register`, and
  `/auth/forgot-password`.
- Payment return/testing: `/payment/callback` and
  `/payment/mock-checkout`.
- Admin: `/admin/login`, `/admin/dashboard`, `/admin/movies`, `/admin/genres`,
  `/admin/rooms`, `/admin/showtimes`, `/admin/pricing`, `/admin/promotions`,
  `/admin/landing`, and `/admin/users`.
- Staff: `/staff/checkin` and `/staff/fnb`.

Admin pages require `ROLE_ADMIN`; staff pages require the staff route guard.
The exact route tree is documented in [`src/routes/README.md`](src/routes/README.md).

## Installation and commands

```bash
npm ci                    # reproducible install from package-lock.json
npm run dev               # Vite development server on port 5173
npm run lint              # ESLint
npm run build             # production bundle
npm test                  # Vitest run
```

For a backend running on another origin, set `VITE_API_BASE_URL` in the local
environment. The default API base is `/api`; services append `/v1/...`.

## UC17 showtime optimization

The admin showtime page uses `showtimeOptimizationService.js` to call the
Spring Boot contract at `/api/v1/admin/ai/schedule-optimization`. It supports
proposal, apply, heatmap, and model-status operations. The real backend is the
default. `VITE_MOCK_UC17=true` selects the deterministic
`showtimeOptimizationMock.js` for isolated frontend tests; that mock keeps
state in memory and does not prove backend or PostgreSQL persistence.

## Dependency scope

The checked-in package manifest is the source of truth. It currently includes
Axios, React Router, React Hook Form, Zod, Sonner, Lucide, Recharts, date-fns,
GSAP/Lenis, QR scanners/renderers, jsPDF/html2canvas, and Vitest/testing
libraries. Do not document packages that are not present in
[`package.json`](package.json).
