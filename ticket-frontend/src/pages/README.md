# Route pages (`src/pages`)

Pages are route-level components. They are split by user journey and match the
routes declared in `src/routes/AppRoutes.jsx`.

```
src/pages/
├── auth/
├── customer/
├── admin/
└── staff/
```

## Customer pages

- `HomePage.jsx`, `MoviesPage.jsx`, and `MovieDetailPage.jsx`: discovery and
  movie details.
- `SeatSelectionPage.jsx`: showtime seat map and seat-lock flow.
- `FnbSelectionPage.jsx`: concession selection after seats are selected.
- `PaymentCallbackPage.jsx` and `MockPaymentPage.jsx`: payment return and local
  mock-payment flows.
- `BookingHistoryPage.jsx` and `MemberProfilePage.jsx`: ticket history and
  membership profile.

## Admin pages

`AdminDashboardPage`, `AdminMoviesPage`, `AdminGenresPage`, `AdminRoomsPage`,
`AdminShowtimesPage`, `AdminPricingRulesPage`, `AdminPromotionsPage`,
`AdminLandingPage`, and `AdminUsersPage` cover analytics, catalog, rooms,
showtimes, pricing, promotions, landing content, and RBAC user management.
`AdminShowtimesPage` contains the UC17 optimization panel.

## Staff and auth pages

- `StaffCheckinPage.jsx` handles QR ticket check-in.
- `StaffFnbPage.jsx` handles staff F&B lookup and fulfillment.
- `LoginPage.jsx`, `RegisterPage.jsx`, and `ForgotPasswordPage.jsx` implement
  customer authentication; `AdminLoginPage.jsx` is the admin entry page.

There is no `pos/` page directory in the current frontend. POS behavior is
represented by the `staff/` pages and the corresponding backend POS module.
