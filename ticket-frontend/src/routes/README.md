# Frontend routing (`src/routes`)

`AppRoutes.jsx` is the source of truth for client-side routing. `AdminRoute`
and `StaffRoute` protect nested operations pages; `ScrollToTop` handles page
navigation. The customer CinemBot widget is hidden on admin, staff, auth, and
payment paths.

## Current routes

| Group | Routes |
| --- | --- |
| Public/customer | `/`, `/movies`, `/movies/:id`, `/booking/:showtimeId`, `/booking/:showtimeId/fnb`, `/my-tickets`, `/member` |
| Redirects | `/bookings` -> `/my-tickets`, `/profile` -> `/member` |
| Auth | `/auth/login`, `/auth/register`, `/auth/forgot-password` |
| Payment | `/payment/callback`, `/payment/mock-checkout` |
| Admin entry | `/admin/login` |
| Admin protected | `/admin/dashboard`, `/admin/movies`, `/admin/genres`, `/admin/rooms`, `/admin/showtimes`, `/admin/pricing`, `/admin/promotions`, `/admin/landing`, `/admin/users` |
| Staff protected | `/staff/checkin`, `/staff/fnb` |

The `/admin` index redirects to `/admin/dashboard`; the `/staff` index
redirects to `/staff/checkin`. The wildcard route currently renders
`HomePage`, not a separate `NotFoundPage`.

UC17 is reached at `/admin/showtimes` and calls the backend through
`showtimeOptimizationService.js`. The frontend mock is enabled only when
`VITE_MOCK_UC17=true`.
