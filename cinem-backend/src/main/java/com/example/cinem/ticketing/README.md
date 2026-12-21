# Ticketing and reservation bounded context

Package `com.example.cinem.ticketing` implements seat selection and holds
(UC03), checkout/payment (UC04), ticket/history (UC05), payment callback
handling, and staff gate check-in (UC15). It also supports the booking paths
used by the customer F&B flow.

## Controllers and paths

- `SeatReservationController` -> `/api/v1/showtimes/{showtimeId}/seats` for
  seat maps and auto-allocation.
- `SeatLockController` -> `/api/v1/showtimes/{showtimeId}/seats/lock` for
  Redis-backed lock and release operations.
- `BookingController` -> `/api/v1/bookings` for booking creation, the signed-in
  customer's `/my-orders`, and order-code lookup.
- `PaymentController` -> `/api/v1/payments` for `/create-url`,
  `/verify-callback`, `/mock-complete`, and `/vnpay-ipn`.
- `TicketController` -> `/api/v1/tickets/{ticketUuid}` for ticket details.
- `TicketCheckinController` -> `/api/v1/tickets/checkin` and
  `/api/v1/tickets/manual-checkin` for staff gate operations.

## Implementation structure

- `SeatLockService` uses Redis for the 300-second temporary hold; the booking
  service revalidates seats and payment state before persistence.
- `BookingService` and `PaymentGatewayService` own transactional checkout and
  VNPAY/mock callback processing.
- `TicketSecurityService` and `TicketCheckinService` enforce ticket ownership,
  signature, status, and check-in rules.
- Request/response records live in `dto/`; repositories and entities remain
  internal to this bounded context.

The public response shape is `common.response.ApiResponse<T>`. The frontend
maps this module through `ticketingService.js`, `ticketService.js`, and
`paymentService.js`.
