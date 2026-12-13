# 📈 Revenue Optimization & Analytics Bounded Context (`com.example.cinem.revenue`)

Covers **UC13: Manage Flexible Pricing**, **UC17 (AI Showtime Optimization)**,
**UC18 (Dashboard): Executive Analytics Dashboard**, and **UC19: Manage
Promotions**. The UC17 Phase 3
implementation is split between the Spring Boot backend and a separate FastAPI
forecast service; its public contract is documented below.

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
  * `PromotionController.java`: Mapped under `/api/v1/admin/promotions` for
    promotion listing, creation, updates, activation, and deactivation (UC19).
  * `PublicPromotionController.java` and `PublicPricingController.java`: Public
    landing-promotion and price-quote reads used by customer flows.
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

## UC17 Phase 3 architecture and operations

UC17 uses a hybrid Java + Python architecture:

1. `ML/serving/` is a read-only FastAPI service. It loads
   `ML/models/uc17-demand-model.json`, reads PostgreSQL candidate/history data,
   predicts demand and builds the deterministic proposal. It listens on port
   `8002`; it does not write showtimes and it does not call Gemini.
2. The Spring Boot revenue module calls the forecast service through
   `ForecastClient` (`RestClient`). `UC17_BASE_URL` defaults to
   `http://localhost:8002` for local development and is set to
   `http://uc17-forecast:8002` inside Docker Compose.
3. `AIShowtimeOptimizerService` owns the public API DTOs and UC14 apply flow.
   Applying a proposal calls `ShowtimeSchedulingService.create()` in one
   transaction, so a failed item rolls back the whole batch.
4. `ScheduleExplainer` is optional enrichment in Java. It sends proposal facts
   to Gemini and only fills `explanation`; it cannot change occupancy, revenue
   or schedule items. Missing Gemini configuration or a Gemini failure leaves
   the proposal available with `explanation = null`.

The public backend path includes the application context path:
`/api/v1/admin/ai/schedule-optimization`. All responses use the common
`ApiResponse { success, message, data, timestamp }` envelope.

Forecast availability and failure behavior:

* `ForecastClient` uses a 3-second connect timeout and a 20-second read
  timeout. Connection failures, timeouts and forecast-service `503` responses
  become a UC17 `503` response from the controller.
* `/propose` returns `503` when the Python model is not ready. `/heatmap`
  returns `503` when the forecast database query is unavailable.
* `/model` is diagnostic: if the forecast service cannot be reached, the
  backend returns `200` with `data.ready = false` rather than failing the page.
* Validation errors from the Python service are converted to backend `400`
  responses. `/apply` preserves `400`, `404` and `409` from UC14 and adds the
  failing item index, room and Vietnam-local date/time to the message.

## 🤖 AI Showtime Optimization contract (UC17)

Base path `/api/v1/admin/ai/schedule-optimization`, ADMIN only (`@PreAuthAdmin`). Every response uses the common
`ApiResponse { success, message, data, timestamp }` envelope; the shapes below are the `data` field.

| Method | Path | Body / query | `data` |
|---|---|---|---|
| `POST` | `/propose` | `{ "weekStart": "2026-12-14" }` | `ScheduleProposalDTO` |
| `POST` | `/apply` | `{ "items": [ApplyItem, ...] }` | `ScheduleItemDTO[]` (the UC14 DTO) |
| `GET` | `/heatmap?days=28` | `days` optional, default 28 | `{ "cells": [HeatmapCell, ...] }` |
| `GET` | `/model` | — | `ModelInfoDTO` |

```json
// ScheduleProposalDTO
{
  "weekStart": "2026-12-14",
  "modelVersion": "2026-12-05",
  "items": [{
    "showtimeId": null,
    "movieId": 1, "movieTitle": "…", "roomId": 2, "roomName": "…", "format": "2D",
    "date": "2026-12-19", "startTime": "18:30",
    "startAt": "2026-12-19T11:30:00Z", "endAt": "2026-12-19T14:16:00Z",
    "basePrice": 100000,
    "predictedOccupancy": 0.91, "expectedRevenue": 4368000,
    "topFactors": [{ "label": "Cuối tuần × 18:30", "contribution": 0.12 }],
    "locked": false
  }],
  "totalExpectedRevenue": 125400000, "baselineExpectedRevenue": 110200000, "upliftPercent": 13.8,
  "warnings": ["Phim 'X' chưa có lịch sử chiếu, dự báo theo thể loại."],
  "explanation": null
}

// ApplyItem: same fields and rules as the UC14 CreateShowtimeRequest
{ "movieId": 1, "roomId": 2, "date": "2026-12-19", "startTime": "18:30", "basePrice": 100000 }

// HeatmapCell: dayOfWeek is ISO (1 = Monday … 7 = Sunday)
{ "dayOfWeek": 6, "slot": "18:30", "avgOccupancy": 0.82, "samples": 24 }

// ModelInfoDTO: when ready = false every other field is null
{ "ready": true, "version": "2026-12-05", "trainedAt": "2026-12-05T10:54:18Z", "maeTest": 0.0710226477026647, "maeBaseline": 0.16817439439203355 }
```

* **Items:** `date` + `startTime` are Vietnam local time and are what `/apply` sends back; `startAt`/`endAt` are
  instants for display. `basePrice` = standard seat price of the room type (base price matrix), as the UC14 form does.
  `locked = true` marks a showtime that already exists (`showtimeId` set): shown only, never sent to `/apply`.
  Totals and uplift cover the new (unlocked) items only; the baseline fills the same free slots round-robin.
* **Candidates:** rooms `ACTIVE`; movies not `ARCHIVED`, released on or before the day, with the room's format.
  For the current week, slots that have already started are skipped.
* **Daily movie cap:** Apply evaluates the final non-cancelled state per Vietnam-local
  calendar day across all rooms. For each movie the cap is
  `max(1, floor(final_showtimes_for_day / 2))`, including locked existing
  showtimes and selected items; there is no single-movie exemption. Existing
  over-cap locked showtimes are grandfathered and cannot receive another item
  for that movie.
* **Validation:** `weekStart` must be a Monday and not before the current week (Asia/Ho_Chi_Minh); `items` 1–200;
  `days` 7–120.

| Status | When |
|---|---|
| `400` | Invalid body or query; on `/apply`, any UC14 rule broken by one item (past time, before 08:00, after 01:00, room under maintenance, movie archived or not yet released, wrong format) |
| `403` | Not ADMIN |
| `404` | `/apply`: movie or room of an item no longer exists |
| `409` | `/apply`: room conflict with an existing showtime (15-minute buffer) |
| `503` | Forecast service unavailable, database unavailable, or `/propose` while the model is not loaded (`/model` still answers with `ready: false`) |

`/apply` is all-or-nothing: on 400, 404 or 409 nothing is created and `message` names the failing item, e.g.
`Suất 3/42 (Phòng 2, 19/12 18:30): Phòng 'Phòng 2' đã có suất chiếu …`. The 503 is raised by a UC17 exception
handled inside the UC17 controller, because the global handler turns `ResponseStatusException` into 500.

| Metric | Definition |
|---|---|
| Occupancy (UC17) | tickets sold / active seats of the room (`physical_seats.is_active`). Same figure as UC18 (`total_seats`), since the room layout editor keeps `total_seats` = non-blocked seats; UC17 counts the seats directly instead of trusting the stored total |
| Expected revenue | predicted occupancy × active seats × `basePrice` (VIP/couple surcharges ignored) |
| Heatmap | non-cancelled showtimes started in the last `days` days, averaged per weekday × slot |
