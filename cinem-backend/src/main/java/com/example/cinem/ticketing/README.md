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
  * `ETicketCheckinController.java`: Mapped under `/api/v1/tickets`:
    * `GET /history`: Authenticated customer booking history.
    * `GET /{orderCode}`: Retrieves e-ticket payload and dynamic HMAC-SHA256 signature.
    * `POST /checkin`: Gate admission scanner validating QR token (< 1s latency).
* **`service/`** & **`service/impl/`**:
  * `RedisSeatLockService.java`: High-concurrency seat locking (`SET ... NX EX 300`) with Redis Lua scripts and PostgreSQL pessimistic locking fallback.
  * `ContiguousSeatAllocator.java`: Algorithm for automatic party seat cluster recommendation (3–6 seats).
  * `BookingPaymentService.java`: Transactional order settlement (`@Transactional`), inventory deduction, and ticket generation.
  * `TicketCheckinService.java`: Validates HMAC signature, prevents double check-in, and enforces admission time windows (-30m to +20m).
* **`repository/`**:
  * `BookingOrderRepository.java`, `TicketRepository.java`, `PaymentTransactionRepository.java`.
* **`entity/`**:
  * `BookingOrder.java`, `Ticket.java`, `PaymentTransaction.java`.
* **`dto/`** (Java 21 Records):
  * `SeatLockRequest.java`, `SeatMatrixResponse.java`, `CheckoutRequest.java`, `BookingOrderDTO.java`, `QRCheckinRequest.java`, `CheckinResultDTO.java`.

