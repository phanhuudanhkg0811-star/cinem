# 📐 Use Case Specification

This document provides a consolidated catalog of the 19 implemented use cases of the **Cinem** system. UC01–UC18 derive from the formal **Use-Case Specification (UCS v1.0 - PA2-D4-UCSPEC-Group01)**; UC19 is the implemented promotions extension.

---

## 1. Master Use Case Catalog

| Use Case ID | Use Case Name | Primary Actor | Priority | Target Release |
|---|---|---|---|---|
| **UC01** | User Authentication & Registration | Guest / Customer | High | R0.1 (Sprint 2) |
| **UC02** | Search & View Movies | Guest / Customer | High | R0.1 (Sprint 2) |
| **UC03** | Book Ticket & Select Seats | Customer / Guest | Critical | R0.1 / R0.5 (Sprint 2-3) |
| **UC04** | Process Payment & F&B | Customer / Guest | Critical | R0.5 (Sprint 3) |
| **UC05** | View E-ticket & History | Customer | Medium | R0.5 (Sprint 3) |
| **UC06** | Chat with CinemBot (RAG Chatbot) | Customer / Guest | High | R0.5 (Sprint 3) |
| **UC07** | Read AI Review Summary | Customer / Guest | Medium | R0.5 (Sprint 3) |
| **UC08** | Group Booking (Contiguous Allocation) | Customer / Guest | High | R0.9 (Sprint 4) |
| **UC09** | Write Verified Review | Customer (Verified Buyer) | Medium | R0.9 (Sprint 4) |
| **UC10** | Manage Membership & Points | Customer (Member) | Medium | R0.9 (Sprint 4) |
| **UC11** | Manage Movie Catalog | Cinema Manager | High | R0.1 (Sprint 2) |
| **UC12** | Manage Rooms & Seats | Cinema Manager | High | R0.1 / R0.9 (Sprint 2-4) |
| **UC13** | Manage Flexible Pricing | Cinema Manager | Medium | R0.9 (Sprint 4) |
| **UC14** | Schedule Showtimes | Cinema Manager | Critical | R0.1 / R0.9 (Sprint 2-4) |
| **UC15** | Scan QR Check-in | Cinema Staff | High | R0.9 (Sprint 4) |
| **UC16** | Manage F&B POS | Cinema Staff | High | R0.9 (Sprint 4) |
| **UC17** | AI Showtime Optimization | Cinema Manager (implemented as `ROLE_ADMIN`) | Medium | R0.9 (Sprint 4) |
| **UC18** | View Dashboard & RBAC | Cinema Manager / Admin | High | R0.9 (Sprint 4) |
| **UC19** | Manage Promotions & Discounts | Cinema Manager / Admin (`ROLE_ADMIN`) | High | R0.9 (Sprint 4) |

---

## 2. High-Level Use Case Diagrams

### 2.1 Customer Web Booking Module
```mermaid
graph LR
    Guest["🧑 Guest"]
    Customer["👤 Customer (Member)"]
    Redis["⚡ Redis Lock Engine"]
    PaymentGW["💳 Payment Gateway"]
    Gemini["🤖 Google Gemini AI"]

    Guest --> UC01["UC01: Register & Login"]
    Guest --> UC02["UC02: Search & View Movies"]
    Guest --> UC03["UC03: Book Ticket & Select Seats"]
    
    Customer --> UC01
    Customer --> UC02
    Customer --> UC03
    Customer --> UC04["UC04: Process Payment & F&B"]
    Customer --> UC05["UC05: View E-ticket & History"]
    Customer --> UC06["UC06: Chat with CinemBot"]
    Customer --> UC07["UC07: Read AI Review Summary"]
    Customer --> UC08["UC08: Group Booking"]
    Customer --> UC09["UC09: Write Verified Review"]
    Customer --> UC10["UC10: Manage Membership & Points"]

    UC03 -.-> Redis
    UC08 -.-> Redis
    UC04 -.-> PaymentGW
    UC06 -.-> Gemini
    UC07 -.-> Gemini
```

### 2.2 Admin & Operations Module
```mermaid
graph LR
    Staff["👔 Cinema Staff"]
    Manager["💼 Cinema Manager"]
    Admin["🛡️ System Admin"]
    GeminiAI["🤖 Gemini AI Engine"]

    Staff --> UC15["UC15: Scan QR Check-in"]
    Staff --> UC16["UC16: Manage F&B POS"]

    Manager --> UC11["UC11: Manage Movie Catalog"]
    Manager --> UC12["UC12: Manage Rooms & Seats"]
    Manager --> UC13["UC13: Manage Flexible Pricing"]
    Manager --> UC14["UC14: Schedule Showtimes"]
    Manager --> UC16
    Manager --> UC17["UC17: AI Showtime Optimization"]
    Manager --> UC18["UC18: View Dashboard (KPIs)"]

    Admin --> UC18["UC18: Manage RBAC & Audit Logs"]
    Admin --> Manager

    UC17 -.-> GeminiAI
```

---

## 3. Detailed Core Use Case Specifications

### UC03: Book Ticket & Select Seats
* **Primary Actor:** Guest / Customer.
* **Preconditions:** Showtime exists at least 15 minutes in the future; room contains available seats.
* **Basic Flow:**
  1. User accesses the seat map for the selected showtime.
  2. System checks permanent DB records and active Redis locks, then renders the seat matrix (Available, Booked, Held).
  3. User clicks an available seat (Standard, VIP, Couple).
  4. System verifies maximum 8-seat limit and issues atomic Redis lock (`SET lock:showtime:{id}:seat:{id} {sessionId} NX EX 300`).
  5. UI updates seat to Emerald Green (SELECTED) and starts a 5:00 countdown timer.
  6. User confirms selection and proceeds to checkout (UC04).
* **Key Alternative Flows:**
  - *Seat Contention:* If another user locks the seat milliseconds earlier, Redis returns error; UI turns seat Amber (HELD) with alert.
  - *Hold Expiration:* If timer reaches 00:00, locks expire automatically; user must re-select seats.
  - *Redis Fallback:* If Redis cache is unreachable, system automatically falls back to PostgreSQL pessimistic locking (`SELECT ... FOR UPDATE`).

### UC04: Process Payment & F&B
* **Primary Actor:** Guest / Customer.
* **Basic Flow:**
  1. User selects optional concession F&B combos.
  2. System verifies physical inventory in PostgreSQL (`FOR UPDATE`).
  3. User enters contact information and selects payment method (VNPAY, MoMo, VietQR, or Mock Payment).
  4. System verifies remaining seat lock TTL >= 60 seconds and creates order in `PENDING_PAYMENT` state.
  5. User completes payment on gateway sandbox.
  6. In a single atomic transaction (`@Transactional`), system sets order to `PAID`, marks seats as `BOOKED`, deducts F&B stock, burns Redis locks, and generates an HMAC-SHA256 signed QR e-ticket.
  7. Asynchronous confirmation email sent; Booking Success stub displayed.
* **Key Alternative Flows:**
  - *Payment Timeout / Expired Lock:* Initiates reconciliation workflow (`PENDING_RECONCILIATION`) for staff manual handling.
  - *Sandbox Outage:* Automatic failover to Mock Payment Engine for zero-downtime grading demonstrations.

### UC06: Chat with CinemBot (RAG Chatbot)
* **Primary Actor:** Guest / Customer.
* **Basic Flow:**
  1. User opens CinemBot widget and submits a natural language question.
  2. System converts query into vector embeddings.
  3. Semantic search executed against PostgreSQL `pgvector` to fetch top-K relevant chunks (schedules, policies).
  4. System builds strict anti-hallucination prompt and invokes Google Gemini API (temperature 0.2).
  5. LLM response streamed to customer.
* **Key Alternative Flows:**
  - *Out of Domain Query:* Predefined polite fallback response.
  - *Insufficient Knowledge:* Explicit ignorance response rather than hallucinating.

### UC14: Schedule Showtimes
* **Primary Actor:** Cinema Manager / System Admin.
* **Basic Flow:**
  1. Manager opens visual calendar grid and selects Room, Movie, Date, and Start Time.
  2. System fetches movie duration, adds mandatory 15-minute cleanup buffer, and calculates projected End Time.
  3. System runs atomic SQL conflict detection query across indexed schedule times (`[StartTime, EndTime + 15m]`).
  4. If conflict-free, system inserts showtime record (`SCHEDULED`), instantiates available seat inventory, and invalidates Redis showtime cache.
* **Key Alternative Flows:**
  - *Hard Conflict:* Displays conflicting movie block in red and recommends earliest available start time.
  - *Recurring Scheduling:* Batch creates showtime slots over date ranges with date-by-date conflict validation.

### UC15: Scan QR Check-in
* **Primary Actor:** Cinema Staff.
* **Basic Flow:**
  1. Staff points device camera at customer QR e-ticket.
  2. Stream decoder extracts payload: `ticket_uuid`, `booking_id`, `showtime_id`, and `signature`.
  3. Backend verifies HMAC-SHA256 signature using server secret key.
  4. System checks PostgreSQL with row-level lock: confirms ticket status is `ISSUED`, date is today, and time is within admission window (-30m to +20m).
  5. Atomic DB update: status set to `CHECKED_IN`, staff ID and timestamp logged.
  6. UI renders green admission card with audible success chime and displays associated F&B combos for pickup.
* **Key Alternative Flows:**
  - *Duplicate Scan / Replay Fraud:* Immediate crimson alert buzzer: "TICKET ALREADY USED".
  - *Unreadable QR / Cracked Screen:* Fallback alphanumeric 8-character manual code entry.

### UC17: AI Showtime Optimization
* **Primary Actor:** Cinema Manager (implemented as `ROLE_ADMIN`, same as UC11–UC14 and UC18).
* **Secondary Actor:** Google Gemini API (optional plain-language explanation).
* **Preconditions:** Manager is signed in; at least one `ACTIVE` room and one non-archived movie released on or before the target week; the demand model file has been loaded at startup.
* **Basic Flow:**
  1. Manager opens the "AI suggestions" tab of the showtime page and picks a target week (Monday, current week or later).
  2. System predicts the occupancy of every candidate (movie, room, day, time slot) with the demand model trained on past showtimes; features use only data before that Monday.
  3. System builds a deterministic CP-SAT proposal over all valid candidates. The solver chooses both the number of new showtimes and their movie, room, and start time under UC14 rules: 15-minute cleanup buffer, opening 08:00, closing 01:00, room format, and the final-state daily cap `max(1, floor(N / 2))` for each movie; existing showtimes are kept as locked blocks. A deterministic greedy scheduler is used only if CP-SAT is unavailable, disabled, infeasible, or produces an invalid proposal.
  4. System shows the proposal grid (movie, time, predicted occupancy, top 3 factors) with total expected revenue and uplift versus a round-robin schedule.
  5. Manager unticks unwanted showtimes and clicks "Apply".
  6. System revalidates the selected batch against the current daily schedule, then creates all ticked showtimes in one transaction through the UC14 scheduling service; they appear in the regular schedule tab.
* **Key Alternative Flows:**
  - *Movie Without History:* Prediction falls back to genre and freshness factors; the proposal carries a warning for that movie.
  - *Room Under Maintenance:* Room is excluded from the proposal.
  - *Existing Showtimes:* Shown as locked and never re-sent on apply.
  - *Current Week:* Time slots that have already started are skipped.
  - *Daily Movie Cap:* If the selected batch would exceed the actual-showtime cap, the whole Apply operation is rejected and no item is created.
  - *Conflict or Rule Violation on Apply:* If any showtime fails (another manager booked the slot, room switched to maintenance, movie archived), the whole batch is rolled back; the error names the failing showtime (409 for a room conflict, 404 if the movie or room no longer exists, 400 for other UC14 rules).
  - *Model Not Loaded:* Proposal returns 503 with a clear message; the regular schedule tab keeps working.
  - *Gemini Unavailable or No API Key:* Proposal is returned without the explanation text.
* **Postconditions:** New showtimes are `SCHEDULED`, exactly as if each had been created through UC14. Proposals are not stored.
* **Business Rules:**
  - The 50% denominator is the number of actual non-cancelled showtime records in the final state for that local calendar day across all rooms, including locked showtimes and selected Apply items. It is not the theoretical room-slot grid, ticket sales, or seat occupancy. For every final state, the cap for each movie is `max(1, floor(total_showtimes / 2))`; there is no single-movie exemption. Pre-existing locked over-cap showtimes are grandfathered and cannot receive additional showtimes for that movie.
  - Occupancy for UC17 = tickets sold / active seats of the room (`physical_seats.is_active`). This equals the UC18 dashboard figure (tickets / `total_seats`), because the room layout editor keeps `total_seats` equal to the number of non-blocked seats; UC17 counts the seats directly so it does not depend on the stored total.
  - Expected revenue of a showtime = predicted occupancy × active seats × base price (standard seat price of the room type).
* **Implementation and operational notes:**
  - The public API is `/api/v1/admin/ai/schedule-optimization`. Spring Boot
    owns authorization, the common response envelope and the transactional
    apply operation; the separate FastAPI service owns model inference and
    deterministic proposal generation.
  - The serving model is the reviewed artifact at
    `ML/models/uc17-demand-model.json`. Missing, invalid or incomplete model
    metadata makes the service report `ready: false`; proposal generation is
    unavailable until a valid model is loaded.
  - `GET /model` remains a diagnostic endpoint and returns `ready: false` when
    the forecast service cannot be read. Forecast connection, timeout and
    service-availability failures are exposed as `503`; invalid requests remain
    `400`.
  - Gemini is optional and is called by the Java backend only to enrich the
    `explanation` field. It is not the source of truth for the schedule, and a
    missing key or Gemini failure does not block a valid deterministic proposal.
  - The current training/history seed is simulated data for pipeline and demo
    validation. Its metrics and uplift must not be presented as production
    demand evidence.
  - CP-SAT is the primary deterministic optimizer. It maximizes expected
    revenue over all valid candidate assignments while choosing the number of
    new showtimes subject to room availability, operating hours, conflicts,
    cleanup buffer and the final-state movie cap. There is no operating-cost
    input in the current contract, so the objective is expected ticket revenue,
    not profit. Greedy is a deterministic fallback only.

### UC19: Manage Promotions & Discounts
* **Primary Actor:** Cinema Manager / Admin (`ROLE_ADMIN`).
* **Basic Flow:** Admin lists, creates, edits, activates, or deactivates
  promotion campaigns with usage limits and applicable channels.
* **Endpoints:** `GET/POST /api/v1/admin/promotions`,
  `PUT /api/v1/admin/promotions/{id}`, and
  `PATCH /api/v1/admin/promotions/{id}/activate|deactivate`.
* **Public Flow:** The landing page reads active campaigns from
  `GET /api/v1/promotions/landing`.
* **Business Rules:** Campaign state changes are audited; coupon usage is
  updated atomically and the existing checkout/F&B flows enforce campaign
  validity and quota.

---

## 4. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 23/10/2026 | Group 01 | Initial baseline submission for PA2. |
| 2.0 | 30/10/2026 | Group 01 | English translation and synthesis of all 18 core use cases. |
| 2.1 | 05/12/2026 | Group 01 | Add detailed UC17 (AI Showtime Optimization) specification. |
| 2.2 | 06/12/2026 | Group 01 | Document the Phase 3 hybrid forecast service, failure behavior and data limitations. |
| 2.3 | 13/12/2026 | Group 01 | Align UC17 wording with the implemented greedy optimizer, final-state cap, RBAC, and production persistence boundary. |
| 2.4 | 14/12/2026 | Group 01 | Make CP-SAT the primary optimizer, remove its Greedy slot-budget dependency, and document Greedy as fallback only. |
