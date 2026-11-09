# UC16 Pre-ordered F&B Handover and Handover History

**Use cases:** UC15 extension 15.6.1 (Pre-ordered F&B Combo Dispensation), UC16 alternative flow 16.2.2.5 (Hand Over Pre-ordered F&B).
**Spec version followed:** the corrected UC16 text (`UCS_Group01_v1.0_Finall_Cuong.docx`): statuses `PENDING` / `FULFILLED`, and **stock is not deducted again** at handover because it was already deducted when the order was paid (UC04 / standalone F&B checkout).
**Base branch:** `dev` (`cd2e9b1`). **Work branch:** `feat/be-fe-uc16-fnb-handover`.

## Problem

The system already sells F&B two ways:

1. Ticket booking with a combo: `BookingServiceImpl` creates an `fnb_orders` row linked by `booking_order_id`.
2. Standalone F&B order: `FnbServiceImpl.createFnbOrder` creates an `fnb_orders` row with `booking_order_id = NULL`; the customer receipt shows a QR that encodes the `FNB-XXXXXXXX` receipt code.

Staff only have the ticket check-in screen (`/staff/checkin`). It lists the combo items but:

- does not show whether the combo was already handed over;
- has no way to look up a standalone F&B order;
- has no button to confirm handover;
- there is no history to look up past handovers.

The existing `PUT /v1/fnb/orders/{code}/fulfill` is unusable as-is: `/v1/fnb/**` is `permitAll` in `SecurityConfig`, so anyone (even anonymous) can mark an order fulfilled; it never checks the current status and does not lock the row, so a second confirmation silently "succeeds".

## Scope

In scope:

- Staff F&B station page: scan a QR or type a code, see the order and its handover status, confirm handover once.
- Handover status and confirm button on the ticket check-in result.
- Handover history for staff: list and filter F&B orders by status, date and keyword.
- Double-handover prevention with a row lock and HTTP 409.
- Audit log entry for each handover.

Out of scope (still part of UC16, separate task): counter sales (16.2.1), void (16.2.2.6), menu management (16.2.2.7), stock locking during checkout.

## Codes accepted by the station

| Input | Example | Resolves to |
|---|---|---|
| Ticket QR payload (HMAC) | scanned from e-ticket | ticket → booking order → F&B order |
| Ticket code | `TCK-1A2B3C4D` | ticket → booking order → F&B order |
| Booking order code | `CNM-20261109-1A2B3C4D` | booking order → F&B order |
| F&B receipt code (typed or receipt QR) | `FNB-ABCD2345` | F&B order directly (booking-linked or standalone) |

Lookup is read-only: scanning a ticket at the F&B station never checks the ticket in.

## Business rules

- R1. Only `ROLE_STAFF` and `ROLE_ADMIN` (`@PreAuthStaff`) can look up, confirm, or view history.
- R2. A booking-linked F&B order can be handed over only when its booking order status is `PAID`. Standalone orders have no payment status column today and are treated as paid once created (current checkout behaviour).
- R3. Confirm locks the `fnb_orders` row (`PESSIMISTIC_WRITE`). If the status is already `FULFILLED`, respond 409 with the message `Đơn bắp nước đã được giao lúc HH:mm dd/MM bởi <staff name>.` and change nothing.
- R4. On success: `fulfillment_status = 'FULFILLED'`, `staff_id = current staff`, `fulfilled_at = now`; write `audit_logs` with action `FNB_HANDOVER_CONFIRMED`, entity `fnb_orders`, entity id = receipt code.
- R5. Handover does not touch stock.
- R6. Handover is independent of ticket admission: a combo can be handed over before or after the ticket is checked in, and also when check-in is denied as `ALREADY_USED`.

## Backend design

### Migration `supabase/migrations/20261109000000_fnb_order_handover.sql`

Idempotent (dev runs Hibernate `ddl-auto=update` before migrations):

```sql
ALTER TABLE fnb_orders ADD COLUMN IF NOT EXISTS fulfilled_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_fnb_orders_status_created ON fnb_orders (fulfillment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fnb_orders_booking_order ON fnb_orders (booking_order_id);
```

Also add `fulfilled_at` (and the columns missing since migration 20261104) to the `fnb_orders` table in `docs/design/cinem-schema.dbml`.

### Entity and repository

- `FnbOrder`: add `Instant fulfilledAt` mapped to `fulfilled_at`.
- `FnbOrderRepository`: add `@Lock(PESSIMISTIC_WRITE)` finders `findByPosReceiptCodeForUpdate`, following `TicketRepository.findByTicketCodeForUpdate`; add a paged, filtered history query (status, created-at range, keyword on receipt code / guest name / guest phone / user name / booking order code).

### API (new controller `pos/controller/StaffFnbController`, base `/v1/staff/fnb`, every method `@PreAuthStaff`)

`/v1/staff/**` already falls under `anyRequest().authenticated()`.

| Method | Path | Body / params | Response `data` |
|---|---|---|---|
| POST | `/lookup` | `{ "qrPayload"?: string, "code"?: string }` (exactly one) | `FnbPickupDTO` |
| POST | `/orders/{receiptCode}/fulfill` | none | `FnbPickupDTO` (status `FULFILLED`) |
| GET | `/orders` | `status` (`ALL`/`PENDING`/`FULFILLED`, default `ALL`), `from`, `to` (ISO date `yyyy-MM-dd`, Vietnam time, inclusive), `q`, `page` (1-based, default 1), `limit` (default 20, max 100) | `{ items: FnbPickupDTO[], page, limit, totalItems, totalPages }` |

Errors: 404 unknown code, 400 invalid QR / bad input / booking not paid, 409 already fulfilled (R3).

`FnbPickupDTO`:

```
fnbOrderId, receiptCode, source ("BOOKING" | "STANDALONE"),
orderCode (booking order code or null), ticketCodes (list, booking only),
movieTitle, roomName, showtimeStart (booking only, else null),
customerName, customerPhone,
items: [{ itemName, quantity, subtotalPrice }], totalAmount, paymentMethod,
fulfillmentStatus, createdAt, fulfilledAt, fulfilledByName
```

### Ticket check-in result

`CheckinResultDTO` gains `FnbPickupInfo fnbOrder` (`receiptCode`, `fulfillmentStatus`, `fulfilledAt`, `fulfilledByName`), null when the booking has no combo. Filled on both admitted and denied results whenever the booking order is known (this is what enables R6 for `ALREADY_USED`).

### Old endpoint

Remove `PUT /v1/fnb/orders/{receiptCode}/fulfill` and `FnbService.fulfillOrder`; the staff endpoint replaces it.

### Tests

- `StaffFnbServiceTest`: lookup by each code type; booking not paid → 400; first confirm succeeds and writes audit; second confirm → 409 with time and staff name; history filter passes parameters through.
- `StaffFnbControllerTest`: every endpoint requires staff/admin.
- Update `TicketCheckinServiceTest` for `fnbOrder` on admitted and `ALREADY_USED`; update `FnbServiceTest` for the removed method.

## Frontend design

- `services/staffFnbService.js`: `lookup({ qrPayload, code })`, `fulfill(receiptCode)`, `listOrders(params)`. Remove `fnbService.fulfillOrder`.
- New page `pages/staff/StaffFnbPage.jsx` at `/staff/fnb` (inside `StaffRoute`), two tabs:
  - **Giao bắp nước**: QR scanner (`@yudiel/react-qr-scanner`, as in `StaffCheckinPage`) plus a code input accepting `TCK-`, `CNM-`, `FNB-`. A scanned value starting with `FNB-`, `TCK-` or `CNM-` is sent as `code`, anything else as `qrPayload`. The result card shows the source, customer, movie/showtime, items, and a badge: yellow `Chờ giao` with a large `Xác nhận đã giao` button, or green `Đã giao lúc HH:mm bởi <name>` with no button. A 409 refreshes the card to the fulfilled state and shows the conflict message with deny feedback.
  - **Lịch sử giao món**: table (receipt code, source, order code, customer, items summary, status, created at, handed over at, handed over by) with status filter, date range (default today), keyword search and pagination.
- `StaffCheckinPage`: show the F&B block whenever `result.fnbOrder` exists (also on `ALREADY_USED`), with the same badge and confirm button; after confirming, update the card in place.
- Navigation between `/staff/checkin` and `/staff/fnb`, plus a link in `AdminLayout`.

## Steps

1. Migration, entity field, repository lock and history query.
2. `StaffFnbService` + controller + DTOs; remove old endpoint.
3. Check-in DTO `fnbOrder`.
4. Backend tests; `./mvnw test` for the touched test classes.
5. Frontend service, F&B station page, check-in page changes, routes and nav.
6. `npm run lint`, `npm run build`.
7. Update `docs/api/api-specification.md` (replace `POST /fnb/pos/handover`) and module READMEs that mention non-existent fulfill endpoints.

## Revision History

| Date | Change |
|---|---|
| 2026-11-09 | Replace the draft UC16 F&B dispensation plan: fix role names and code formats, add standalone orders, history, and the security fix for the old fulfill endpoint. |
