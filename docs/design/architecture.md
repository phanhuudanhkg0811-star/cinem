# 🏗️ System Architecture & Design

This document details the software architecture, technical stack, domain entity relationships, and sequence diagrams for the **Cinem** platform.

---

## 1. System Architecture Overview

Cinem follows a decoupled, multi-tier client-server architecture designed for high scalability, real-time seat reservation, and AI-assisted workflows.

### 1.1 Architecture Diagram

```mermaid
graph TB
    subgraph Client Tier
        WebCustomer["Customer Web SPA<br/>(React 19 + Vite 8 + repository CSS)"]
        WebAdmin["Admin & Staff Portal<br/>(React 19 + Vite 8)"]
    end

    subgraph API & Application Gateway Tier
        Gateway["Reverse Proxy & Load Balancer<br/>(Nginx / Vite Proxy)"]
        Backend["Spring Boot 4.1.1 REST API<br/>(Java 21, Spring Security, Data JPA)"]
    end

    subgraph Data & Cache Tier
        Postgres[("PostgreSQL 16 + pgvector<br/>Relational Data & Vectors")]
        RedisCache[("Redis 7<br/>Distributed Seat Locks & Sessions")]
    end

    subgraph External Services Tier
        Gemini["Google Gemini AI API<br/>(RAG & optional UC17 explanation)"]
        Forecast["UC17 Forecast Service<br/>(FastAPI / Python :8002)"]
        Payment["Payment Gateways<br/>(VNPAY, MoMo, VietQR)"]
        SMTP["Mail Service<br/>(E-ticket Delivery)"]
    end

    WebCustomer -- "HTTPS / JSON" --> Gateway
    WebAdmin -- "HTTPS / JSON" --> Gateway
    Gateway --> Backend
    Backend -- "JPA / Hibernate" --> Postgres
    Backend -- "Jedis / Lettuce" --> RedisCache
    Backend -- "REST / optional explanation" --> Gemini
    Backend -- "REST / UC17_BASE_URL" --> Forecast
    Forecast -- "read-only SQL" --> Postgres
    Backend -- "IPN / Webhook" --> Payment
    Backend -- "SMTP" --> SMTP
```

### 1.2 Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Frontend** | React, Vite, repository CSS | 19.2 / 8.3 | Customer web booking and admin dashboards |
| **Backend** | Spring Boot, Spring Security | 4.1.1 (Java 21) | Core RESTful services, JWT auth, business logic |
| **ORM** | Hibernate (Spring Data JPA) | 7.x | Relational object-relational mapping |
| **Relational Database** | PostgreSQL | 16 | Relational data persistence (users, bookings, movies) |
| **Vector Database** | `pgvector` Extension | 0.7+ | Vector similarity search for RAG chatbot |
| **In-Memory Cache** | Redis | 7.x | High-throughput distributed seat locking (5m TTL) |
| **UC17 Forecast** | Python, FastAPI, PostgreSQL | Python 3.x / port 8002 | Read-only demand prediction and deterministic CP-SAT proposal generation with greedy fallback |
| **AI Engine** | Google Gemini API | Configured by `RAG_CHAT_MODEL` and `GEMINI_SUMMARY_MODEL` | CinemBot/review generation and optional UC17 explanation; Gemini does not choose the schedule |
| **Containerization** | Docker & Docker Compose | Latest | Standardized multi-container runtime |

### 1.3 CinemBot RAG data flow

The RAG service uses PostgreSQL as both the source database and the vector store.
The ingest command reads `movies`, `movie_reviews`, `knowledge_documents`,
`pricing_base_matrix`, and active `pricing_rules`, then chunks the generated
documents and stores normalized `multilingual-e5-small` vectors (384 dimensions)
in `knowledge_embeddings`. The table has an HNSW cosine index.

```text
PostgreSQL source tables
        -> RAG ingest (hash, embed changed chunks, upsert/delete)
        -> knowledge_embeddings (pgvector 384 + HNSW)
        -> RAG ask (query embedding + cosine top-k)
        -> Gemini answer with citations
```

PostgreSQL/pgvector is the only RAG vector store; the application does not create
or read a local JSON index. `RAG_DATABASE_URL` may override the Docker-local
`POSTGRES_*` connection settings. `GET /health` checks
the PostgreSQL-backed store and reports its current `chunk_count`.

---

## 2. Entity Relationship Diagram (ERD)

The core domain model reflects cinema operations: users, movies, auditoriums, seats, showtimes, bookings, tickets, concessions, and reviews.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ LOYALTY_LEDGER : "owns"
    ROLES ||--o{ USERS : "assigned_to"

    MOVIES ||--o{ SHOWTIMES : "scheduled_in"
    MOVIES ||--o{ REVIEWS : "receives"
    GENRES }|--|{ MOVIES : "categorizes"

    AUDITORIUMS ||--o{ SEATS : "contains"
    AUDITORIUMS ||--o{ SHOWTIMES : "hosts"

    SHOWTIMES ||--o{ TICKETS : "allocates"
    SEATS ||--o{ TICKETS : "reserved_as"

    BOOKINGS ||--|{ TICKETS : "contains"
    BOOKINGS ||--o{ BOOKING_FNB : "includes"
    FNB_ITEMS ||--o{ BOOKING_FNB : "ordered_in"
    BOOKINGS ||--o{ PAYMENTS : "settled_by"

    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone
        varchar role
        varchar status
        int loyalty_points
    }

    MOVIES {
        bigint id PK
        varchar title
        text synopsis
        int duration_minutes
        date release_date
        varchar age_rating
        varchar poster_url
        varchar trailer_url
        varchar status
    }

    AUDITORIUMS {
        bigint id PK
        varchar name UK
        varchar format
        int total_seats
        varchar status
    }

    SEATS {
        bigint id PK
        bigint auditorium_id FK
        varchar seat_row
        int seat_col
        varchar seat_type
        boolean is_active
    }

    SHOWTIMES {
        bigint id PK
        bigint movie_id FK
        bigint auditorium_id FK
        timestamp start_time
        timestamp end_time
        decimal base_price
        varchar status
    }

    BOOKINGS {
        bigint id PK
        varchar order_code UK
        bigint user_id FK
        decimal total_amount
        varchar status
        timestamp created_at
    }

    TICKETS {
        bigint id PK
        bigint booking_id FK
        bigint showtime_id FK
        bigint seat_id FK
        decimal price
        varchar qr_payload
        varchar qr_signature
        varchar status
    }

    FNB_ITEMS {
        bigint id PK
        varchar name
        varchar category
        decimal price
        int stock_quantity
    }
```

---

## 3. High-Concurrency Distributed Seat Locking

To guarantee zero double-booking in high-concurrency environments, Cinem utilizes Redis atomic operations (`SET ... NX EX 300`) alongside database fallback.

```mermaid
sequenceDiagram
    autonumber
    actor Patron as Customer Browser
    participant API as Spring Boot API
    participant Redis as Redis 7 Cache
    participant DB as PostgreSQL 16

    Patron->>API: POST /api/v1/bookings/seats/lock (ShowtimeId, SeatId, SessionId)
    API->>Redis: SET lock:showtime:{id}:seat:{id} {sessionId} NX EX 300
    
    alt Lock Acquired Successfully
        Redis-->>API: OK (1)
        API-->>Patron: 200 OK (Locked, TTL: 300s)
    else Seat Already Locked by Another Patron
        Redis-->>API: NIL (0)
        API-->>Patron: 409 Conflict ("SEAT_ALREADY_LOCKED")
    else Redis Cache Unreachable (Failover)
        API->>DB: SELECT * FROM seats WHERE id = ? FOR UPDATE
        API->>DB: INSERT INTO temp_seat_holds (...)
        DB-->>API: Success
        API-->>Patron: 200 OK (DB Fallback Lock Active)
    end
```

---

## 4. End-to-End Booking & Payment Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant FE as Frontend Client
    participant BE as Spring Boot Backend
    participant Redis as Redis Cache
    participant GW as Payment Sandbox (VNPAY/MoMo)
    participant DB as PostgreSQL 16

    User->>FE: Select seats & proceed to checkout
    FE->>BE: POST /api/v1/bookings/checkout
    BE->>Redis: Validate remaining seat TTL >= 60s
    BE->>DB: Check F&B inventory (SELECT FOR UPDATE)
    BE->>DB: Create Order (Status: PENDING_PAYMENT)
    BE->>GW: Request signed payment URL
    GW-->>BE: Return checkout URL
    BE-->>FE: Redirect to Payment Gateway
    
    User->>GW: Authorize payment on Sandbox
    GW->>BE: POST /api/v1/payments/ipn (Signed Webhook)
    
    BE->>BE: Verify cryptographic signature (HMAC-SHA512)
    alt Payment Validated
        rect rgb(230, 255, 230)
            BE->>DB: [Atomic Transaction]<br/>1. Order status = PAID<br/>2. Insert Tickets (status: ISSUED)<br/>3. Deduct F&B Inventory
            BE->>Redis: Delete temporary seat hold keys
            BE->>BE: Generate HMAC-SHA256 signed QR Code
            BE-->>GW: IPN ACK (RspCode: 00)
            FE->>BE: GET /api/v1/bookings/{orderCode}
            BE-->>FE: Return Confirmed Order & QR E-ticket
        end
    else Payment Cancelled / Timeout
        rect rgb(255, 230, 230)
            BE->>DB: Order status = CANCELLED
            BE->>Redis: Evict seat locks immediately
            BE-->>FE: Order failed, seats released
        end
    end
```

---

## 5. Security & Access Control (RBAC)

* **Authentication:** Stateless authentication using signed JSON Web Tokens (HMAC-SHA256).
* **Role Hierarchy:**
  * `ROLE_CUSTOMER`: Access to personal booking, reviews, loyalty history.
  * `ROLE_STAFF`: Access to QR scanning (`/tickets/checkin`) and counter POS (`/fnb/pos`).
  * `ROLE_ADMIN`: Administrative and operational authority over movie catalog,
    auditoriums, pricing, showtimes, UC17 AI optimization, employee accounts,
    RBAC assignments, and security audit logs. The codebase has no
    manager-specific role enum; UC17 uses `ROLE_ADMIN`.
* **Controller Enforcement:** Every sensitive endpoint is secured with `@PreAuthorize("hasRole('...')")`.

---

## 6. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial architecture draft. |
| 2.0 | 30/10/2026 | Group 01 | Complete English architecture document with ERD, Redis sequence, and booking flow. |
