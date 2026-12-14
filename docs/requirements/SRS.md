# 📋 Software Requirements Specification (SRS)

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements for the **Cinem** Cinema Ticket Booking & Theater Management System. It serves as the baseline for system architecture, implementation, and verification throughout the 10-week development lifecycle.

### 1.2 Project Scope
Cinem is an online cinema booking and theater operations platform comprising 19 core features. It provides customers with a web portal for movie discovery, real-time seat reservation, concession purchasing, and AI customer support, while offering theater staff and management an administrative portal for movie cataloging, hall layout editing, dynamic pricing, showtime scheduling, point-of-sale operations, promotions, and business analytics.

### 1.3 Intended Audience
This specification is intended for the project development team (Group 01), quality assurance engineers, course instructors, and teaching assistants (FIT - HCMUS).

### 1.4 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|---|---|
| **SRS** | Software Requirements Specification |
| **RUP** | Rational Unified Process |
| **RBAC** | Role-Based Access Control |
| **JWT** | JSON Web Token |
| **RAG** | Retrieval-Augmented Generation |
| **TTL** | Time-To-Live |
| **POS** | Point of Sale |
| **F&B** | Food & Beverage |
| **HMAC** | Hash-Based Message Authentication Code |

---

## 2. Overall Description

### 2.1 Product Perspective
Cinem is an autonomous multi-tier web application structured as a monorepo:
* **Frontend:** Single-page application built with React 19 and Vite 8, using the repository's CSS stylesheets.
* **Backend:** REST API built with Spring Boot 4.1.1 running on Java 21.
* **Database & Cache:** PostgreSQL 16 with `pgvector` for vector embeddings, and Redis 7 for distributed seat locking and session management.
* **AI Engine:** Google Gemini API integrated via RAG architecture.

### 2.2 System Modules & High-Level Functions
The system is divided into two primary functional modules:
1. **Customer Web Booking Module:** Authentication, movie discovery, real-time seat reservation, concession checkout, e-ticket issuance, CinemBot chatbot, AI review summarization, group booking, verified reviews, and loyalty rewards.
2. **Admin & Theater Operations Module:** Movie catalog management, auditorium & seat layout designer, flexible pricing rules, showtime scheduling, camera-based QR check-in, counter F&B POS, AI showtime optimization, executive analytics dashboard, and RBAC administration.

### 2.3 User Classes and Characteristics

| Actor | Description |
|---|---|
| **Guest** | Unauthenticated visitor browsing movies, showtimes, and public information. |
| **Customer** | Authenticated patron reserving seats, ordering concessions, paying, and writing reviews. |
| **Cinema Staff** | Theater employee operating the counter POS and scanning tickets at entry gates. |
| **Cinema Manager** | Business actor for movie, room, pricing, showtime, and analytics operations; in the current implementation this actor is mapped to `ROLE_ADMIN` because no separate manager enum exists. |
| **System Admin** | Superuser managing employee accounts, RBAC permissions, and system audit logs. |

### 2.4 Design and Implementation Constraints
* **Development Duration:** 10 weeks across 5 two-week Sprints.
* **Budget Constraint:** $0 budget; utilizing free tiers and open-source tooling only.
* **Team Capacity:** Fixed 5-member team with no external hiring.
* **Language Requirement:** All official project documentation and commits must be in English.

---

## 3. Functional Requirements (19 Core Features)

### 3.1 Customer Web Booking Module
* **FR-001 (UC01): User Authentication & Registration:** Register accounts with BCrypt password hashing; login issuing signed JWT tokens with RBAC claims.
* **FR-002 (UC02): Search & View Movies:** Discover movies via Hero Banner, filter by genre/status/format, and inspect Film Strip showtime timelines.
* **FR-003 (UC03): Book Ticket & Select Seats:** Interactive 2D seat map with distributed Redis locking (5-minute TTL, max 8 seats per order, double-booking prevention).
* **FR-004 (UC04): Process Payment & F&B:** Order concession combos with real-time inventory validation; pay via VNPAY, MoMo, VietQR, or Mock Payment fallback; generate HMAC-SHA256 signed tickets.
* **FR-005 (UC05): View E-ticket & History:** Display booking records, dynamic QR check-in codes, and downloadable PDF tickets.
* **FR-006 (UC06): Chat with CinemBot (RAG Chatbot):** Conversational assistant using pgvector semantic retrieval and Google Gemini API for factual theater inquiries.
* **FR-007 (UC07): Read AI Review Summary:** Multi-perspective synthesis of verified reviews (Pros, Cons, Consensus) generated on demand, cached in `review_ai_summaries`, and served with a deterministic local fallback when Gemini is unavailable.
* **FR-008 (UC08): Group Booking:** Automatic contiguous seat block allocation (3–6 seats) across rows with atomic all-or-nothing Redis reservation.
* **FR-009 (UC09): Write Verified Review:** Gated review submission strictly for customers who attended the screening; profanity filter applied.
* **FR-010 (UC10): Manage Membership & Points:** Accumulate loyalty points per transaction, track tiers, and redeem points for concession vouchers.

### 3.2 Admin & Theater Operations Module
* **FR-011 (UC11): Manage Movie Catalog:** Create, edit, and soft-archive movies; manage genres; control screening statuses.
* **FR-012 (UC12): Manage Rooms & Seats:** Configure auditoriums (2D/3D/IMAX), visual seat layout designer (Standard/VIP/Couple/Blocked), and maintenance mode.
* **FR-013 (UC13): Manage Flexible Pricing:** Base price matrix, time slot / weekend / holiday surcharges, customer discounts, and real-time preview calculator.
* **FR-014 (UC14): Schedule Showtimes:** Visual room calendar scheduling, automated overlap conflict detection (< 300ms), mandatory 15-minute turnaround buffer, and recurring scheduling.
* **FR-015 (UC15): Scan QR Check-in:** Camera-based QR ticket scanner (< 1s latency), cryptographic signature check, admission time window validation, and F&B alert.
* **FR-016 (UC16): Manage F&B POS:** Point-of-sale interface for staff, atomic inventory deduction, online pre-order handover, and manager-approved order voiding.
* **FR-017 (UC17): AI Showtime Optimization:** A versioned model in the UC17
  FastAPI forecast service predicts occupancy from historical showtimes. A
  deterministic CP-SAT optimizer returns an advisory weekly proposal and
  chooses the number and assignment of new showtimes under the UC14/UC17
  constraints; a deterministic Greedy scheduler is used only as a fallback.
  `ROLE_ADMIN` may select and apply items through the UC14 scheduling service
  in one transaction. Gemini is optional explanation enrichment only and does
  not choose movies, rooms, or times. The local history seed is simulated/demo
  data, not production demand evidence.
* **FR-018 (UC18): View Dashboard & RBAC:** Real-time business KPIs (revenue, tickets, occupancy), user access control, instant token revocation in Redis, and immutable audit logs.
* **FR-019 (UC19): Manage Promotions & Discounts:** Admin-only campaign and
  voucher CRUD, scheduled activation/deactivation, applicable-channel rules,
  usage limits with atomic quota updates, and audit logging. Active campaigns
  are exposed to the public landing page.

---

## 4. Non-Functional Requirements

### 4.1 Performance (NF-P)
* **NF-P1:** Redis seat lock acquisition and release round-trip latency must not exceed 1.0 second under 95th percentile load.
* **NF-P2:** QR code check-in verification round-trip must complete within 1.0 second.
* **NF-P3:** Customer web pages must achieve First Contentful Paint (FCP) < 1.5s and Largest Contentful Paint (LCP) < 3.0s.
* **NF-P4:** Core REST API endpoints must respond within 500ms for 95% of incoming requests.

### 4.2 Security (NF-S)
* **NF-S1:** Stateless JWT authentication must be enforced across all protected REST endpoints.
* **NF-S2:** Method-level RBAC authorization (`@PreAuthorize`) must be strictly applied on server controllers.
* **NF-S5:** All communication channels must utilize TLS 1.3 encryption; no plain card data may be stored.
* **NF-S6:** QR code tokens must be cryptographically signed using HMAC-SHA256 with a rotating server secret.

### 4.3 Reliability & Availability (NF-R)
* **NF-R1:** Automatic graceful degradation to PostgreSQL pessimistic locking if Redis is unreachable.
* **NF-R3:** Transparent switch to internal Mock Payment engine if external payment sandboxes experience outages.
* **NF-R4:** ACID-compliant transactional consistency across multi-entity database operations (`@Transactional`).

### 4.4 Usability (NF-U)
* **NF-U1:** Responsive design adapting to desktop (1920x1080), tablet (768x1024), and mobile viewports (375x812).
* **NF-U4:** High-contrast typography and Cinema Dark Luxury theme for clear visibility in dimmed lighting.

---

## 5. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial baseline submission for PA1. |
| 2.0 | 30/10/2026 | Group 01 | Updated to English and aligned with UCS v1.0 and SDP v2.0. |
