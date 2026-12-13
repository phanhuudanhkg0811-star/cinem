# 🚀 Cinem Project Development Phases & Roadmap

This document synthesizes and standardizes the engineering roadmap directly from the **Software Development Plan (SDP v2.0)** and **Use-Case Specification (UCS v1.0)** for Group 01, outlining the detailed technical path across all Sprints and Phases during the 10-week lifecycle of the Cinem project.

---

## 1. Development Framework Overview

The project adopts a **Hybrid RUP-Scrum** model (Rational Unified Process combined with Agile Scrum):
* **Total Duration:** 10 weeks (03/10/2026 – 12/12/2026).
* **Cadence:** 5 Sprints (2 weeks per Sprint).
* **3 Core RUP Phases:**
  1. **Inception:** Sprint 1 (Weeks 1 – 2)
  2. **Elaboration:** Sprint 2 & 3 (Weeks 3 – 6)
  3. **Construction:** Sprint 4 & 5 (Weeks 7 – 10)
* **Team Organization (5 members):**
  - **Phan Huu Danh (Lead/PM + Full-Stack Developer):** Project scheduling & management, Core Backend (Auth JWT/RBAC, Redis Distributed Seat-Locking, Booking transaction logic, QR check-in backend, GitHub Actions CI pipeline).
  - **Phi Hoang Duc (Full-Stack Developer):** Customer Web Frontend (React 19 + Vite 8 + repository CSS), Movie discovery, Interactive Seat-Map UI, Booking & Payment checkout, E-ticket view.
  - **Nguyen Van Cuong (Full-Stack Developer):** Admin Dashboard layout & routing, Movie catalog CRUD, Screening Room & Seat layout designer, Showtime scheduling, Counter F&B POS, Revenue reporting.
  - **Dinh Sy Bao (AI Engineer):** Vector Database setup (PostgreSQL + pgvector), RAG pipeline development, Google Gemini API integration, CinemBot Chatbot, AI Review Summarization.
  - **Do Duc Duy Thang (AI Engineer):** Movie recommendation engine, Dynamic Pricing model, AI-driven showtime optimization.

---

## 2. 19 Core Features & Use Cases Map

The CINEM system encompasses 19 core features grouped into two functional modules:

### Module 1: Customer Web Booking (9 Use Cases)
* **UC01: User Authentication & Registration** – Customer registration/login, stateless JWT token issuance, BCrypt password hashing, RBAC.
* **UC02: Search & View Movies** – Movie discovery, Hero banner carousel, filtering by status/genre/format, Film Strip horizontal date schedule.
* **UC03: Book Ticket & Select Seats** – Visual seat grid selection, distributed in-memory Redis lock (5-minute TTL), race-condition & double-booking prevention, maximum 8-seat limit.
* **UC04: Process Payment & F&B** – Concession F&B combo ordering, physical stock verification, VNPAY/MoMo Sandbox, VietQR, and Mock Payment fallback, HMAC-SHA256 digital ticket signature.
* **UC05: View E-ticket & History** – Booking history ledger, dynamic encrypted QR code rendering, PDF pass export.
* **UC06: Chat with CinemBot (RAG Chatbot)** – AI assistant powered by Google Gemini API and pgvector semantic search (strict anti-hallucination prompt).
* **UC07: Read AI Review Summary** – On-demand cached synthesis of verified customer reviews (Pros, Cons, Consensus), with Gemini enrichment and a local fallback.
* **UC08: Group Booking** – Contiguous seat block allocation algorithm (parties of 3–6), atomic multi-seat reservation using Redis Lua scripts.
* **UC09: Write Verified Review** – Post-screening customer rating and text reviews, strictly gated to verified ticket holders, automated profanity filter.
* **UC10: Manage Membership & Points** – Loyalty tier tracking, point accrual and redemption for concession vouchers.

### Module 2: Admin & Theater Operations (10 Use Cases)
* **UC11: Manage Movie Catalog** – Master movie repository, genre management, screening state lifecycle (Coming Soon, Now Showing, Ended), soft archive.
* **UC12: Manage Rooms & Seats** – Auditorium setup (2D, 3D, IMAX Laser), interactive seat matrix editor (Standard, VIP, Couple, Blocked/Aisle), room maintenance toggling.
* **UC13: Manage Flexible Pricing** – Base tariff configuration, dynamic surcharges (golden hours, weekends, holidays), customer discounts, real-time formula calculator.
* **UC14: Schedule Showtimes** – Calendar scheduling grid, atomic conflict detection (< 300ms latency), mandatory 15-minute turnaround/cleaning buffer, recurring scheduling.
* **UC15: Scan QR Check-in** – Fast camera-based QR decoding (< 1s round-trip), HMAC-SHA256 cryptographic verification, admission time window (-30m to +20m), pre-ordered F&B alert.
* **UC16: Manage F&B POS** – Counter point-of-sale interface for cinema staff, atomic inventory stock deduction, pickup verification for online pre-orders, order voiding with manager PIN.
* **UC17: AI Showtime Optimization** – Machine learning demand prediction based on historical sales and occupancy to recommend optimal screening slots.
* **UC18: View Dashboard & RBAC** – Real-time executive KPI metrics (gross revenue, occupancy %, top movies), user role administration, instant session eviction in Redis, immutable security audit logging.
* **UC19: Manage Promotions & Discounts** – Admin campaign and voucher management with channel rules, schedules, atomic usage quota, and activation/deactivation audit logging.

---

## 3. Phase Plan & Sprint Breakdown

```mermaid
gantt
    title 10-Week Master Project Schedule (Hybrid RUP-Scrum)
    dateFormat  YYYY-MM-DD
    section Phase 1: Inception
    Sprint 1 (PA0, PA1 Baseline)         :done, s1, 2026-10-03, 2026-10-23
    section Phase 2: Elaboration
    Sprint 2 (PA2, PA3 - Release R0.1)   :active, s2, 2026-10-24, 2026-11-07
    Sprint 3 (PA4 - Release R0.5 Beta)   :s3, 2026-11-08, 2026-11-21
    section Phase 3: Construction
    Sprint 4 (Release R0.9 RC)           :s4, 2026-11-22, 2026-12-05
    Sprint 5 (PA5, Release R1.0 Final)   :s5, 2026-12-06, 2026-12-12
```

---

### Phase 1: Inception Phase (Project Initiation & Scaffolding)
* **Timeline:** Sprint 1 (03/10/2026 – 23/10/2026)
* **Primary Focus:**
  * Define project vision, system boundaries, cinema domain requirements, and the initial feature baseline.
  * Establish technical scaffolding: Monorepo layout, Docker Compose (PostgreSQL, pgvector, Redis), Spring Boot 4.1.1, and React 19 + Vite 8 blank projects.
  * Define team governance: CONTRIBUTING conventions, Git Flow, Jira sprint boards, Slack channels.
* **Deliverables:**
  * `05/10/2026`: **PA0 – Project Proposal** (Registration + 18 Core Features approval).
  * `23/10/2026`: **PA1 – Vision Document & Software Development Plan (SDP v1.0)**.
* **Milestone:** **M1 – Inception Review** (Approved on Moodle).
* *Note: In Sprint 1, no business logic code is written; focus is on architecture skeleton and requirement baselines.*

---

### Phase 2: Elaboration Phase (Core Architecture & Critical Features)
This phase tackles primary technical risks: distributed locking, secure transactions, and AI RAG integration.

#### Sprint 2 (24/10/2026 – 07/11/2026) — *Official Coding Kickoff*
* **Primary Focus:** Use Case formal specifications, Spring Security JWT/RBAC, movie catalog APIs, Redis seat lock prototype, and initial UI.
* **Deliverables:**
  * `24/10/2026`: **PA2 – Use Case Model & Detailed Specifications** (UCS v1.0).
  * `07/11/2026`: **PA3 – Software Architecture Document (SAD) & Test Plan**.
* **Release Point:** **R0.1 (Internal Alpha – 30/10/2026)**
* **Sprint 2 Backlog & Tasks:**
  1. *Backend Core (Phan Huu Danh):*
     - Implement JWT authentication & RBAC authorization filter (`Customer`, `Staff`, `Admin`).
     - Build Redis Seat-Lock Prototype (`SET lock:showtime:{id}:seat:{id} {sessionId} NX EX 300`).
     - Configure GitHub Actions CI pipeline for automated Maven build and frontend linting on PRs.
  2. *Customer Frontend (Phi Hoang Duc):*
     - Build responsive UI: Home page, Hero carousel, Movie listing, and Movie Detail page.
     - Implement interactive Seat-Map UI: 2D curved screen, seat tiers (Standard/VIP/Couple), selection state.
  3. *Admin Operations (Nguyen Van Cuong):*
     - CRUD REST APIs for Movies, Genres, Rooms, and Showtimes.
     - Build Admin Dashboard base layout, sidebar navigation, and role-guarded routes.
  4. *AI Engine (Dinh Sy Bao, Do Duc Duy Thang):*
     - Setup pgvector extension in PostgreSQL, build document ingestion pipeline (FAQs, theater policies).
     - Prototype RAG pipeline using Google Gemini API.
     - Formulate Movie Recommendation and Dynamic Pricing models.

#### Sprint 3 (08/11/2026 – 21/11/2026)
* **Primary Focus:** End-to-end booking & payment checkout, payment sandboxes, CinemBot completion, and unit test coverage.
* **Deliverables:**
  * `21/11/2026`: **PA4 – Implementation Report 1** (including screenshots and test logs).
* **Release Point:** **R0.5 (Beta Increment – 13/11/2026)**
* **Sprint 3 Backlog & Tasks:**
  1. Production-ready Redis Seat-Locking service (concurrency tested with 100+ simulated users).
  2. End-to-end booking checkout: VNPAY / MoMo Sandbox integration + robust Mock Payment Fallback.
  3. Complete CinemBot RAG: > 80% accuracy on cinema QA test suite, verified zero hallucination.
  4. Implement on-demand AI Review Summarization with cached results and a local fallback.
  5. Achieve backend unit test coverage: JaCoCo line coverage ≥ 80%.

---

### Phase 3: Construction Phase (Full Feature Integration & Acceptance Testing)
Complete the remaining admin and operational modules, perform integration testing, and prepare deployment.

#### Sprint 4 (22/11/2026 – 05/12/2026)
* **Primary Focus:** Operational workflows (F&B POS, QR check-in, group booking algorithm, AI showtime optimizer).
* **Release Point:** **R0.9 (Release Candidate – Code Freeze on 05/12/2026)**.
* **Sprint 4 Backlog & Tasks:**
  1. *Operations & POS (Nguyen Van Cuong, Phan Huu Danh):*
     - Complete Admin Dashboard: Room seat layout designer, flexible pricing engine, promotion management.
     - Counter F&B POS: Fast counter ordering, atomic stock deduction, online pickup verification.
     - Camera QR Check-in: Sub-second validation (< 1s), HMAC-SHA256 signature verification, audio/visual cues.
  2. *Booking Enhancements (Phi Hoang Duc, Phan Huu Danh):*
     - UC08: Contiguous Group Booking auto-allocation (3–6 seats) with atomic Lua script batch lock.
     - UC09: Verified Buyer movie reviews with automated profanity filter.
     - UC10: Loyalty points tracking and voucher redemption.
  3. *Advanced AI Modules (Dinh Sy Bao, Do Duc Duy Thang):*
     - UC17: AI Showtime Optimization based on occupancy history and genre demand.
     - Dynamic Pricing model execution for peak hours and holiday surcharges.
  4. *Code Freeze (05/12/2026):* The tracked feature set is completed and interconnected.

#### Sprint 5 (06/12/2026 – 12/12/2026)
* **Primary Focus:** Acceptance testing, bug fixing, deployment verification, user documentation, and final defense demo.
* **Deliverables:**
  * `12/12/2026`: **PA5 – Implementation Report 2, User Manual, Deployment Guide, Final Closeout Report**.
* **Release Point:** **R1.0 (Final Release – 12/12/2026)**
* **Sprint 5 Backlog & Tasks:**
  1. Conduct full End-to-End Acceptance Testing: > 90% pass rate, < 5 minor defects.
  2. Performance validation: Seat-lock latency < 1s, API response time < 500ms, QR scan < 1s.
  3. Docker Compose and cloud demo deployment (Vercel / Render / Supabase).
  4. Author comprehensive User Manual with step-by-step screenshots for Customers, Staff, and Admins.
  5. Live final defense demo with Course Instructor & TA (MSc. Nguyen Le Hoang Dung).

---

## 4. Release Milestones & Delivery Matrix

| Release | Sprint | Target Date | Target Audience | Primary Scope |
|---|---|---|---|---|
| **R0.1** *(Internal Alpha)* | Sprint 2 | 30/10/2026 | Internal Team | JWT Auth, Movie Catalog API, Redis Seat-Lock prototype, Customer UI skeleton. |
| **R0.5** *(Beta)* | Sprint 3 | 13/11/2026 | Instructor / TA | End-to-end booking flow, VNPAY/Mock Payment, CinemBot RAG, AI Review Summary. |
| **R0.9** *(Release Candidate)* | Sprint 4 | 27/11 – 05/12/2026 | Instructor + Testers | Tracked features functional (Admin, F&B POS, QR Check-in, Group Booking, AI Optimize, promotions). Code freeze. |
| **R1.0** *(Final Release)* | Sprint 5 | 12/12/2026 | All Stakeholders | E2E tested, Docker/Cloud deployment, User Manual, Final Closeout Report (PA5). |

---

## 5. Critical Path & Risk Management

### Project Critical Path:
$$T1 \text{ (Project Mgmt)} \rightarrow T2 \text{ (Requirements \& Specs)} \rightarrow T3 \text{ (Backend Core \& Redis Lock)} \rightarrow T6 \text{ (Payment, QR, POS)} \rightarrow T8 \text{ (Integration Test)} \rightarrow T9 \text{ (Deployment \& Demo)}$$
*Any delay along this critical path directly impacts the final submission deadline of 12/12/2026.*

### Key Technical Risks & Contingencies:
1. **Gemini API Quota Exhaustion:** Cache frequent query results in Redis; implement static fallback responses; prepare offline mock AI responses for evaluation.
2. **Redis In-Memory Instability:** Maintain automatic graceful fallback to PostgreSQL pessimistic locking (`SELECT ... FOR UPDATE`).
3. **Payment Sandbox Unavailability:** Transparently switch to internal Mock Payment engine to guarantee uninterrupted grading demonstrations.
4. **pgvector Incompatibility:** Maintain migration plan for Pinecone or ChromaDB free-tier instances.

---

> 📝 *This document serves as the single source of truth for engineering execution across Group 01 members and AI coding assistants.*
