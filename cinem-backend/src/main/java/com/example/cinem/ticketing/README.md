# 🎟️ Ticketing & Reservation Bounded Context (`com.example.cinem.ticketing`)

Covers **UC03: Book Ticket & Select Seats**, **UC04: Process Payment & F&B**, **UC05: View E-ticket & History**, **UC08: Group Booking**, and **UC15: Scan QR Check-in**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `SeatReservationController.java`: Mapped under `/api/v1/showtimes/{showtimeId}/seats`:
    * `GET /`: Combined seat map with real-time states (`AVAILABLE`, `HELD`, `BOOKED`).
    * `POST /lock`: Acquires atomic single seat hold in Redis (5-minute TTL).
    * `DELETE /lock`: Explicitly releases active hold.
    * `POST /batch-lock`: Atomically reserves contiguous seat clusters (UC08).
  * `BookingCheckoutController.java`: Mapped under `/api/v1/bookings`:
    * `POST /checkout`: Initiates booking invoice in `PENDING_PAYMENT` state.
    * `POST /payments/create-url`: Generates signed payment gateway checkout URLs (VNPAY, MoMo, VietQR, Mock).
    * `POST /payments/ipn`: Webhook endpoint validating cryptographic transaction responses.
  * `TicketController.java`: Mapped under `/api/v1/tickets`:
    * `GET /{ticketUuid}`: E-ticket detail with QR payload (owner, or any ticket for STAFF/ADMIN).
  * `TicketCheckinController.java` (UC15, `@PreAuthStaff` = STAFF + ADMIN): Mapped under `/api/v1/tickets`:
    * `POST /checkin` body `{qrPayload, gateId?}`: Gate admission from a scanned QR.
    * `POST /manual-checkin` body `{ticketCode, gateId?}`: Fallback when the QR cannot be read.
    * Every business outcome returns HTTP 200 with `CheckinResultDTO.outcome`
      (`ADMITTED`, `ALREADY_USED`, `TOO_EARLY`, `TOO_LATE`, `INVALID_QR`, `NOT_FOUND`,
      `TICKET_CANCELLED`, `SHOWTIME_CANCELLED`, `ORDER_NOT_PAID`) and `admitted`.
    * Admission window is `cinem.checkin.early-minutes` (30) before to `cinem.checkin.late-minutes` (20) after start.
    * Every attempt is written to `audit_logs` (`TICKET_CHECKIN` / `TICKET_CHECKIN_DENIED`).
* **`service/`** & **`service/impl/`**:
  * `RedisSeatLockService.java`: High-concurrency seat locking (`SET ... NX EX 300`) with Redis Lua scripts and PostgreSQL pessimistic locking fallback.
  * `ContiguousSeatAllocator.java`: Algorithm for automatic party seat cluster recommendation (3–6 seats).
  * `BookingPaymentService.java`: Transactional order settlement (`@Transactional`), inventory deduction, and ticket generation.
  * `TicketCheckinService.java` / `impl/TicketCheckinServiceImpl.java`: Verifies the HMAC QR via `TicketSecurityService`, row-locks the ticket (`findByTicketUuidForUpdate`), rejects reuse, cancelled tickets/showtimes and unpaid orders, enforces the admission window, then records `checked_in_at/by` and `gate_id`.
* **`repository/`**:
  * `BookingOrderRepository.java`, `TicketRepository.java`, `PaymentTransactionRepository.java`.
* **`entity/`**:
  * `BookingOrder.java`, `Ticket.java`, `PaymentTransaction.java`.
* **`dto/`** (Java 21 Records):
  * `SeatLockRequest.java`, `SeatMatrixResponse.java`, `CheckoutRequest.java`, `BookingOrderDTO.java`, `CheckinRequest.java`, `ManualCheckinRequest.java`, `CheckinResultDTO.java`, `CheckinOutcome.java`.

