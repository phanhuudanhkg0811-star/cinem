# 📈 Revenue Optimization & Analytics Bounded Context (`com.example.cinem.revenue`)

Covers **UC13: Manage Flexible Pricing** and **UC18 (Dashboard): Executive Analytics Dashboard**. UC17 (AI Showtime Optimization) is planned, not built.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `PricingRuleController.java`: Mapped under `/api/v1/pricing` (admin only):
    * `GET /rules`, `POST /rules`, `PUT /rules/{id}`: List, create and update pricing rules.
    * `PATCH /rules/{id}/status`: Activates or deactivates a rule (no delete).
    * `POST /rules/preview?excludeId=`: Conflict and sample-price preview for a draft rule.
    * `GET /base-matrix`, `PUT /base-matrix`: Reads and updates the base price matrix.
    * `POST /estimate`: Real-time ticket tariff preview calculator.
  * `AnalyticsDashboardController.java`: Mapped under `/api/v1/admin/analytics` (ADMIN only, `@PreAuthAdmin`):
    * `GET /dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD`: Revenue dashboard (see contract below).
* **`service/`** & **`service/impl/`**:
  * `PricingCalculationService.java`: Computes final seat price:  
    $$\text{Price} = \text{round}_{1000}\big(\text{ShowtimeBase} + (\text{SeatPrice}_{\text{table}} - \text{StandardPrice}_{\text{table}}) + \sum\text{Surcharges} - \text{Discount}\big)$$
  * `RevenueAnalyticsService.java` / `impl/RevenueAnalyticsServiceImpl.java`: Builds the dashboard; `RevenueAnalyticsQueries.java` holds the native SQL, `AnalyticsRows.java` the row projections.
* **`repository/`**:
  * `PricingRuleRepository.java`, `BasePriceEntryRepository.java`.
* **`entity/`**:
  * `PricingRule.java`, `BasePriceEntry.java`.
* **`dto/`** (Java 21 Records):
  * `PricingRuleRequest.java`, `PricingRuleDTO.java`, `BaseMatrixDTO.java`, `DashboardDTO.java`, etc.

---

## 📊 Analytics Dashboard contract (UC18)

`GET /api/v1/admin/analytics/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD`

* ADMIN only. `from`/`to` optional; default = last 7 days ending today (Asia/Ho_Chi_Minh). Range is inclusive, max 92 days; `from > to` or more than 92 days returns 400.
* Response `DashboardDTO { range, kpis{totalRevenue, ticketRevenue, fnbRevenue, ticketsSold, fnbOrders, occupancyRate}, revenueByDay[], topMovies[<=5], genreShare[] }`. `occupancyRate` and `genreShare[].share` are fractions in 0..1 (not percentages).

| Metric | Definition |
|---|---|
| Ticket revenue (per order) | `seat_subtotal * total_amount / (seat_subtotal + fnb_subtotal)` (pro-rata coupon split, floored), PAID orders only |
| Bundled F&B | `total_amount - ticket part` of the booking order |
| Standalone F&B | `fnb_orders.total_amount` where `booking_order_id IS NULL` (bundled `fnb_orders` rows are NOT added; they hold gross prices) |
| Day | Order `created_at` in Vietnam time |
| Tickets sold | ISSUED / CHECKED_IN tickets of PAID orders, by order date |
| Occupancy | seats sold / `total_seats` over non-cancelled showtimes that already started in the range |
| Top movies | Ranked by ticket revenue |
| Genre share | By tickets sold; a multi-genre movie counts for each of its genres |

Database: index migration `supabase/migrations/20261108000000_analytics_indexes.sql`; demo history seed `supabase/seeds/analytics-history.sql` via `make db-seed-analytics` (idempotent, 120 days of `HIST-` data). Frontend: `/admin/dashboard` (`AdminDashboardPage`), the default landing page for admins.

## Planned (UC17, not built)

`ShowtimeOptimizationController` (`/api/v1/admin/ai/schedule-optimization`: `POST /propose`, `POST /apply`) and `AIShowtimeOptimizerService`.
