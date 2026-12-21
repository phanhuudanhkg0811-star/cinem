# 🚀 CINEM – ARCHITECTURE & FEATURE SPECIFICATION
### Engineering Roadmap & Bounded Contexts (SDP v2.0 & SAD v2.0)

> **Project:** CINEM – Cinema Ticket Booking & Theater Management Platform  
> **Course:** Software Architecture & Engineering (FIT - HCMUS)  
> **Supervisor:** MSc. Nguyen Le Hoang Dung  
> **Timeline:** 10 Weeks (03/10/2026 – 12/12/2026) | 5 Sprints (2 Weeks / Sprint)  
> **Framework:** Hybrid RUP + Agile Scrum

---

## 🏛️ 1. ARCHITECTURAL BOUNDED CONTEXTS OVERVIEW

The CINEM system adopts a Domain-Driven Design (DDD) Bounded Context decomposition. The system is split into **6 independent architectural components**, mapping 1-to-1 with Java Spring Boot packages and React frontend service modules:

```
                                  ┌──────────────────────────────────────────────┐
                                  │            CINEM SYSTEM GATEWAY              │
                                  │   Reverse Proxy / API Gateway (Vite/Nginx)   │
                                  └──────────────────────┬───────────────────────┘
                                                         │
         ┌───────────────────┬───────────────────┼───────────────────┬───────────────────┐
         ▼                   ▼                   ▼                   ▼                   ▼
   ┌───────────┐       ┌───────────┐       ┌───────────┐       ┌───────────┐       ┌───────────┐
   │ 4.1       │       │ 4.2       │       │ 4.3       │       │ 4.4       │       │ 4.5       │
   │ Identity  │       │ Theater   │       │ Ticketing │       │ Point Of  │       │ Customer  │
   │ Access    │       │ Catalog   │       │ Resv      │       │ Sale      │       │ Engage    │
   └─────┬─────┘       └─────┬─────┘       └─────┬─────┘       └─────┬─────┘       └─────┬─────┘
         │                   │                   │                   │                   │
         └───────────────────┴─────────┐         │         ┌─────────┴───────────────────┘
                                       ▼         ▼         ▼
                                ┌─────────────────────────────────────────┐
                                │ 4.6 Revenue Optimization & Analytics    │
                                └─────────────────────────────────────────┘
```

### Component Directory Mapping:

| # | Bounded Context | Spring Boot Package | Frontend Service | Scope & Domain Responsibility |
|:---:|---|---|---|---|
| **4.1** | **`IdentityAccess`** | `com.cinem.identity` | `authService.js` | User onboarding, BCrypt hashing, stateless JWT issuance, token revocation, RBAC. |
| **4.2** | **`TheaterCatalog`** | `com.cinem.catalog` | `catalogService.js` | Movie repository, auditorium configurations, seat matrix definitions, showtime scheduling. |
| **4.3** | **`TicketingReservation`** | `com.cinem.ticketing` | `bookingService.js`<br/>`paymentService.js` | Real-time Redis seat holds, contiguous group allocation, checkout, payment gateway IPN, QR check-in. |
| **4.4** | **`PointOfSale`** | `com.cinem.pos` | `posService.js` | Counter concession POS touch interface, online combo fulfillment, atomic inventory deduction. |
| **4.5** | **`CustomerEngagement`** | `com.cinem.engagement` | `botService.js` | CinemBot RAG (Gemini + pgvector), AI review summary synthesis, verified reviews, loyalty ledger. |
| **4.6** | **`RevenueOptimization`** | `com.cinem.revenue` | `pricingService.js`<br/>`showtimeOptimizationService.js`<br/>`analyticsService.js`<br/>`promotionService.js` | Flexible pricing, UC17 showtime proposals, executive KPI dashboards, and promotions. |

---

## 📋 2. 19 CORE FEATURES & SPECIFICATION DIRECTORY

| UC ID | Feature Name | Priority | Component / Package | Target Release | Key Technical Requirements |
|:---:|---|:---:|---|:---:|---|
| **UC01** | User Authentication & Registration | High | `IdentityAccess` | **R0.1** (Sprint 2) | Stateless JWT (15m Access + 7d Refresh), BCrypt cost 12, Redis token blacklist. |
| **UC02** | Search & View Movies | High | `TheaterCatalog` | **R0.1** (Sprint 2) | GIN Trigram fuzzy search (`pg_trgm`), status filtering, Film Strip schedule view. |
| **UC03** | Book Ticket & Select Seats | Critical | `TicketingReservation` | **R0.1 / R0.5** (Sprint 2-3) | Redis distributed atomic lock (`SET ... NX EX 300`), 5m TTL, DB unique constraint. |
| **UC04** | Process Payment & F&B | Critical | `TicketingReservation` | **R0.5** (Sprint 3) | Sandbox gateways (VNPAY, MoMo, VietQR) + Mock fallback, atomic `@Transactional`. |
| **UC05** | View E-ticket & History | Medium | `TicketingReservation` | **R0.5** (Sprint 3) | Dynamic QR code with cryptographic HMAC-SHA256 signature, client-side PDF export. |
| **UC06** | Chat with CinemBot (RAG) | High | `CustomerEngagement` | **R0.5** (Sprint 3) | Local multilingual-e5-small embeddings (384-dim) + PostgreSQL pgvector HNSW retrieval, Gemini grounded answer. |
| **UC07** | Read AI Review Summary | Medium | `CustomerEngagement` | **R0.5** (Sprint 3) | On-demand cached summary of verified buyer reviews (Pros, Cons, Consensus), with Gemini enrichment and local fallback. |
| **UC08** | Group Booking (Contiguous) | High | `TicketingReservation` | **R0.9** (Sprint 4) | Center-seeking contiguous seat allocation algorithm (3–6 seats), atomic Redis Lua lock. |
| **UC09** | Write Verified Review | Medium | `CustomerEngagement` | **R0.9** (Sprint 4) | Gated review submission strictly for checked-in ticket holders, automated profanity filter. |
| **UC10** | Manage Membership & Points | Medium | `CustomerEngagement` | **R0.9** (Sprint 4) | 5% transaction points accrual, tier tracking (Silver, Gold, Platinum), voucher redemption. |
| **UC11** | Manage Movie Catalog | High | `TheaterCatalog` | **R0.1** (Sprint 2) | Master movie repository, genre mapping, lifecycle state management (`NOW_SHOWING`, `COMING_SOON`, `ARCHIVED`). |
| **UC12** | Manage Rooms & Seats | High | `TheaterCatalog` | **R0.1** (Sprint 2) | Multi-format auditoriums (2D, 3D, IMAX), interactive grid editor (Standard, VIP, Sweetbox). |
| **UC13** | Manage Flexible Pricing | Medium | `RevenueOptimization` | **R0.9** (Sprint 4) | Dynamic tariff calculation: Base tariff + Surcharges (IMAX, VIP, Peak hours, Weekends) - Discounts. |
| **UC14** | Schedule Showtimes | Critical | `TheaterCatalog` | **R0.1** (Sprint 2) | Automated schedule collision detector (< 300ms) with mandatory 15-minute turnaround buffer. |
| **UC15** | Scan QR Check-in | High | `TicketingReservation` | **R0.9** (Sprint 4) | High-speed camera scanner (< 1s latency), HMAC-SHA256 signature verification, admission window validation. |
| **UC16** | Manage F&B POS | High | `PointOfSale` | **R0.9** (Sprint 4) | Counter POS touchscreen sales, online order combo fulfillment, atomic inventory deduction. |
| **UC17** | AI Showtime Optimization | Medium | `RevenueOptimization` | **R0.9** (Sprint 4) | Machine learning demand forecasting based on historical occupancy to recommend optimal screening slots. |
| **UC18** | Dashboard & RBAC | High | `IdentityAccess` & `RevenueOptimization` | **R0.9** (Sprint 4) | Executive KPI analytics (revenue, tickets, occupancy %), user role administration, session eviction. |
| **UC19** | Manage Promotions & Discounts | High | `RevenueOptimization` & `POS` | **R0.9** (Sprint 4) | Admin campaign/voucher CRUD, channel and schedule rules, atomic usage quota, activation/deactivation audit. |

---

## 📅 3. 10-WEEK SPRINT SCHEDULE & RELEASE MILESTONES

```mermaid
gantt
    title 10-WEEK MASTER SCHEDULE (HYBRID RUP-SCRUM)
    dateFormat  YYYY-MM-DD
    section Phase 1: Inception
    Sprint 1: PA0, PA1 Baseline, Monorepo Scaffolding     :done, s1, 2026-10-03, 2026-10-23
    section Phase 2: Elaboration
    Sprint 2: PA2, PA3 Baseline, Release R0.1 (Alpha)    :active, s2, 2026-10-24, 2026-11-07
    Sprint 3: PA4 Baseline, Release R0.5 (Beta)          :s3, 2026-11-08, 2026-11-21
    section Phase 3: Construction
    Sprint 4: Release R0.9 (Release Candidate)           :s4, 2026-11-22, 2026-12-05
    Sprint 5: PA5 Deliverables, Final Release R1.0       :s5, 2026-12-06, 2026-12-12
```

### Release Milestones:

| Sprint | Timeline | RUP Phase | Release Point | Deliverables | Verification Focus |
|:---:|:---:|:---:|:---:|:---:|---|
| **Sprint 1** | 03/10 – 23/10 | Inception | **Build B0** | **PA0, PA1** (Proposal, Vision, SDP) | Scaffolding, Monorepo setup, Supabase database baseline, CI/CD pipeline. |
| **Sprint 2** | 24/10 – 07/11 | Elaboration | **R0.1 (Alpha)** | **PA2, PA3** (Use Cases, SAD, Test Plan) | JWT Authentication, Movie Catalog APIs, Redis Seat-Lock prototype, initial Web UI. |
| **Sprint 3** | 08/11 – 21/11 | Elaboration | **R0.5 (Beta)** | **PA4** (Implementation Report 1) | End-to-end booking flow, payment sandbox integration, CinemBot RAG, JaCoCo $\ge 80\%$. |
| **Sprint 4** | 22/11 – 05/12 | Construction | **R0.9 (RC)** | *Code Freeze (05/12)* | Complete the tracked feature set (Admin, F&B POS, QR check-in, Group booking, AI Showtime optimizer, and promotions). |
| **Sprint 5** | 06/12 – 12/12 | Construction | **R1.0 (Final)** | **PA5** (User Manual, Final Demo) | End-to-end acceptance testing ($\ge 90\%$ pass rate), cloud deployment, final project defense. |

---

## ⚙️ 4. WORKFLOW & CONVENTIONAL STANDARDS

1. **Branching Strategy:**
   * Work is strictly prohibited directly on `main` or `dev`.
   * Feature branches must branch off `dev` using: `<type>/<scope>-<short-description>` (e.g. `feat/be-auth-api`, `feat/fe-seat-map`, `feat/ai-rag-pipeline`).
2. **Conventional Commits:**
   * Format: `<type>(<scope>): <short description>` (English, imperative present tense, no trailing period).
   * Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
3. **Pull Request & Definition of Done:**
   * PRs must target `dev`.
   * Automated GitHub Actions CI must pass successfully (`./mvnw compile test-compile` and `npm run lint && npm run build`).
