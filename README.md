# 🎬 Cinem – Cinema Ticket Booking & Theater Management System

An online movie ticket booking and theater management platform built with Spring Boot, React, PostgreSQL, Redis and Google Gemini AI (CinemBot RAG chatbot and AI review summaries).

Current release: **R0.5 – Beta (`v0.5-beta`)**.

---

## 1. Tech Stack Overview

| Layer               | Technology                                   | Version          | Notes                                                                 |
| ------------------- | -------------------------------------------- | ---------------- | --------------------------------------------------------------------- |
| **Frontend**        | React + Vite (plain CSS, CSS variables)      | 19 / 8           | SPA on port `5173` (served by nginx in Docker, proxies `/api/`)        |
| **Backend**         | Spring Boot (Java 21, Maven Wrapper)         | 4.1.1            | REST API on port `8080`, context path `/api`, endpoints under `/v1/…` |
| **Database**        | PostgreSQL                                   | 16 (alpine)      | Port `5433` on the host, database `cinem_db`                          |
| **Cache & Locks**   | Redis                                        | 7.x              | Seat holds with a 300-second (5-minute) TTL, port `6379`              |
| **CinemBot (RAG)**  | Python service (`RAG/`)                      | Python 3.10+     | `multilingual-e5-small` embeddings, PostgreSQL/pgvector HNSW store, port `8001` |
| **AI Engine**       | Google Gemini API                            | 2.5 Flash / 3.5 Flash-Lite | `gemini-2.5-flash`: review summaries (UC07); `gemini-3.5-flash-lite`: CinemBot answers (UC06) |
| **Payment**         | VNPAY sandbox + internal mock payment page   | –                | MoMo and VietQR are simulated by the mock page in R0.5                |
| **Orchestration**   | Docker & Docker Compose                      | Latest           | PostgreSQL, Redis, backend and frontend containers                    |

Authentication uses stateless JWT (access token 15 minutes, refresh token 7 days) with three roles: `CUSTOMER`, `STAFF`, `ADMIN`.

---

## 2. Repository Layout

```
cinem/
├── cinem-backend/       # Spring Boot REST API (Java 21)
│   └── src/main/java/com/example/cinem/
│       ├── identity/    # Auth, JWT, users & roles
│       ├── catalog/     # Movies, genres, rooms, seats, showtimes
│       ├── ticketing/   # Seat locks, bookings, payments, QR check-in
│       ├── pos/         # F&B menu, orders, staff POS
│       ├── engagement/  # Reviews, AI summaries, loyalty
│       ├── revenue/     # Pricing rules, promotions, analytics
│       ├── bot/         # CinemBot relay to the RAG service
│       └── landing/, notification/, common/
├── ticket-frontend/     # React SPA (Vite)
├── RAG/                 # Python CinemBot retrieval service (ingest / ask / serve)
├── supabase/            # PostgreSQL migrations, seeds & tests
├── tests/
│   └── blackbox/        # PA4 black-box API tests against the running stack
├── docs/                # Engineering documentation
│   ├── requirements/    # SRS & use cases
│   ├── design/          # Architecture & DB schema (DBML)
│   ├── api/             # REST API specification
│   ├── ui/              # UI/UX specification
│   ├── testing/         # Test plan & black-box test evidence
│   └── reports/         # Progress reports
├── .github/workflows/   # CI (GitHub Actions)
├── docker-compose.yml   # Multi-container orchestration
├── Makefile             # Development shortcuts (`make help`)
├── .env.example         # Environment variable template
├── AGENTS.md            # AI agent context & guidelines
└── CONTRIBUTING.md      # Git flow & commit conventions
```

---

## 3. Quick Start Guide

### Prerequisites

- [Docker & Docker Compose](https://www.docker.com/) (recommended)
- [Java 21 JDK](https://adoptium.net/) (local backend development)
- [Node.js 22 LTS](https://nodejs.org/) (local frontend development)
- [Python 3.10+](https://www.python.org/) (CinemBot RAG service)

### Step 1: Clone & Configure Environment

```bash
git clone <repository-url>
cd cinem
cp .env.example .env     # Fill in your own values; never commit .env
```

### Step 2: Run via Docker Compose (Recommended)

```bash
# Start PostgreSQL + Redis + Backend + Frontend
make up                  # or: docker compose up -d --build

# Load demo data (movies, showtimes, accounts)
make db-seed
```

**Access URLs:**

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:8080/api](http://localhost:8080/api)
- **PostgreSQL:** `localhost:5433` (database `cinem_db`)
- **Redis:** `localhost:6379`

### Step 3: Start the CinemBot RAG Service (UC06)

The RAG service runs outside Docker Compose. Without it, the chatbot cannot answer.

```bash
python -m venv RAG/.venv
source RAG/.venv/bin/activate          # Windows: RAG\.venv\Scripts\activate
python -m pip install -r RAG/requirements.txt

python -m RAG ingest                   # Sync movies, reviews, knowledge & pricing into PostgreSQL/pgvector
python -m RAG serve                    # HTTP API on 127.0.0.1:8001 (GET /health, POST /ask)
```

- The backend calls the service at `RAG_BASE_URL` (default `http://localhost:8001`).
- When the backend runs **inside Docker**, set `RAG_BASE_URL=http://host.docker.internal:8001` in `.env` and start the service with `python -m RAG serve --host 0.0.0.0`.
- `GEMINI_API_KEY` is read from `RAG/.env` or `.env`. `RAG_DATABASE_URL` may override the local `POSTGRES_*` settings; otherwise RAG uses the same PostgreSQL credentials as Docker Compose.
- Re-run `ingest` after movie, review, knowledge document, or pricing data changes. It upserts only new/changed chunks and removes deleted chunks from `knowledge_embeddings`.
- Check readiness with `curl http://127.0.0.1:8001/health` (PowerShell: `Invoke-RestMethod http://127.0.0.1:8001/health`). The response includes `chunk_count`.
- Full guide: [RAG/README.md](RAG/README.md).

### Step 4 (optional): Run Services Standalone for Development

```bash
# Terminal 1 - Database & Redis containers
make dev-db

# Terminal 2 - Spring Boot backend
make dev-backend
# or: cd cinem-backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Terminal 3 - Frontend dev server
make dev-frontend
# or: cd ticket-frontend && npm run dev
```

---

## 4. Helpful Commands

| Action                             | Makefile Command         | Docker / CLI Alternative                                      |
| ---------------------------------- | ------------------------ | ------------------------------------------------------------- |
| Show all available commands        | `make help`              | —                                                             |
| View aggregated logs               | `make logs`              | `docker compose logs -f`                                      |
| Connect to PostgreSQL CLI          | `make db-shell`          | `docker compose exec postgres psql -U cinem_user -d cinem_db` |
| Apply new migrations               | `make db-migrate`        | —                                                             |
| Load demo data                     | `make db-seed`           | —                                                             |
| Load 56 days of analytics history  | `make db-seed-analytics` | —                                                             |
| Hard reset database volume         | `make db-reset`          | `docker compose down -v && docker compose up -d postgres`     |
| Stop all containers                | `make down`              | `docker compose down`                                         |
| Clean containers, images & volumes | `make clean`             | `docker compose down -v --rmi local`                          |

---

## 5. Testing & Quality Checks

| Check                                   | Command                                                    |
| --------------------------------------- | ---------------------------------------------------------- |
| Frontend lint & build (run by CI)       | `cd ticket-frontend && npm run lint && npm run build`      |
| Frontend UI tests (Vitest)              | `cd ticket-frontend && npm test`                           |
| Backend compile (run by CI)             | `cd cinem-backend && ./mvnw compile test-compile`          |
| Backend unit & functional tests + JaCoCo | `cd cinem-backend && ./mvnw test` (report: `target/site/jacoco/index.html`) |
| Black-box API tests (PA4)               | See [tests/blackbox/README.md](tests/blackbox/README.md)   |

CI (`.github/workflows/ci-dev.yml`) runs on every push and pull request to `dev`: frontend `npm ci` → `npm run lint` → `npm run build`, and backend `./mvnw compile` → `./mvnw test-compile`. Unit tests are run locally for now.

---

## 6. Development Team (Group 01)

| Member Name          | Student ID | Core Role                                                                 |
| -------------------- | ---------- | ------------------------------------------------------------------------- |
| **Phan Huu Danh**    | 24120280   | Project Manager + FullStack (Backend Core, Redis Seat-Lock, Auth, CI)     |
| **Phi Hoang Duc**    | 24120248   | FullStack Developer (Customer Web UI, Seat Map, Booking & Payment)        |
| **Nguyen Van Cuong** | 24120274   | FullStack Developer (Admin Dashboard, Movie Catalog, F&B POS)             |
| **Dinh Sy Bao**      | 24120262   | AI Engineer (RAG Pipeline, Gemini API, CinemBot, AI Review Summary)       |
| **Do Duc Duy Thang** | 24120442   | AI Engineer (Dynamic Pricing, Recommendation, Showtime Optimization)      |

---

## 7. License & Academic Attribution

Developed for the **Software Architecture & Engineering** curriculum at **FIT – Ho Chi Minh City University of Science (HCMUS)**, 2026.
