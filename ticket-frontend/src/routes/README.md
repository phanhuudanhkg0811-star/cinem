# 🚦 Routing Configuration (`src/routes/`)

Manages client-side URL route declarations and access authorization trees using React Router DOM.

---

## 📂 Key Implementations:

### `AppRoutes.jsx`
* **Public Routes:**
  * `/` (Home page)
  * `/movies/:id` (Movie details)
  * `/login`, `/register`, `/forgot-password`
* **Customer Protected Routes (Requires authenticated session):**
  * `/booking/:showtimeId` (Seat selection)
  * `/checkout` (Payment checkout)
  * `/my-tickets/:orderCode` (E-ticket view)
  * `/history` (Booking history)
  * `/loyalty` (Membership rewards)
* **Staff Protected Routes (Requires `ROLE_STAFF` or `ROLE_ADMIN`):**
  * `/staff/fnb` (F&B handover and fulfillment)
  * `/staff/checkin` (Camera QR gate check-in)
* **Admin Protected Routes (Requires `ROLE_ADMIN`):**
  * `/admin/dashboard` (Analytics dashboard)
  * `/admin/movies` (Movie catalog CRUD)
  * `/admin/rooms` (Auditorium layout editor)
  * `/admin/showtimes` (Showtime scheduler)
  * `/admin/pricing` (Pricing rule configuration)
  * `/admin/promotions` (Promotion and voucher management)
  * `/admin/landing` (Landing-page content management)
  * `/admin/users` (RBAC user administration)
* **Fallback Route:**
  * `*` renders `NotFoundPage.jsx`.
