# 📐 Use Case Specification

This document provides a consolidated catalog of the 18 core use cases of the **Cinem** system, derived from the formal **Use-Case Specification (UCS v1.0 - PA2-D4-UCSPEC-Group01)**.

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
| **UC17** | AI Showtime Optimization | Cinema Manager | Medium | R0.9 (Sprint 4) |
| **UC18** | View Dashboard & RBAC | Cinema Manager / Admin | High | R0.9 (Sprint 4) |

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

---

## 4. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 23/10/2026 | Group 01 | Initial baseline submission for PA2. |
| 2.0 | 30/10/2026 | Group 01 | English translation and synthesis of all 18 core use cases. |
