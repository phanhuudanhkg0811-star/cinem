# 🎬 Cinem – Cinema Ticket Booking & Theater Management System

An enterprise online movie ticket booking and theater management platform powered by Spring Boot, React, PostgreSQL with pgvector, Redis, and Google Gemini AI.

---

## 1. Tech Stack Overview

| Layer | Technology | Version | Notes |
|---|---|---|---|
| **Frontend** | React 19 + Vite 8 + Tailwind CSS | 19.2 / 8.3 | SPA on Port `5173` |
| **Backend** | Spring Boot 4.1.1 (Java 21) | 4.1.1 | REST API on Port `8080`, Context Path `/api` |
| **Database** | PostgreSQL 16 + pgvector | 16 | Relational data & vector embeddings, Port `5433` |
| **Cache & Locks** | Redis | 7.x | Real-time seat locking (5m TTL), Port `6379` |
| **AI Engine** | Google Gemini API | 1.5 / 2.0 | RAG Chatbot (CinemBot) & Showtime Optimization |
| **Orchestration**| Docker & Docker Compose | Latest | Standardized container development environment |

---

## 2. Repository Layout

```
cinem/
├── cinem-backend/       # Spring Boot REST API (Java 21)
├── ticket-frontend/     # React SPA (Vite + Tailwind CSS)
├── database/            # Database initialization scripts (PostgreSQL + pgvector)
├── docs/                # Comprehensive engineering documentation
│   ├── development-phases.md  # 10-Week Roadmap & Sprint Backlogs
│   ├── requirements/          # SRS & 18 Use Case Specifications
│   ├── design/                # Architecture, ERD & Sequence Diagrams
│   ├── api/                   # REST API Specification
│   ├── ui/                    # UI/UX Specifications & Design System
│   ├── testing/               # Quality Assurance & Test Plan
│   └── reports/               # Sprint Progress & Status Reports
├── .github/workflows/   # CI/CD Workflows (GitHub Actions)
├── docker-compose.yml   # Multi-container service orchestration
├── Makefile             # Development helper shortcuts
├── AGENTS.md            # AI Agent context & guidelines
└── CONTRIBUTING.md      # Team git flow & commit conventions
```

---

## 3. Quick Start Guide

### Prerequisites
* [Docker & Docker Compose](https://www.docker.com/) (recommended)
* [Java 21 JDK](https://adoptium.net/) (for local backend development)
* [Node.js 22 LTS](https://nodejs.org/) (for local frontend development)

### Step 1: Clone & Configure Environment
```bash
git clone <repository-url>
cd cinem
cp .env.example .env     # Review and adjust environment variables if needed
```

### Step 2: Run via Docker Compose (Recommended)
```bash
# Start all services (PostgreSQL + Redis + Backend + Frontend)
make up

# Or without Make:
docker compose up -d --build
```

**Access URLs:**
* **Frontend Portal:** [http://localhost:5173](http://localhost:5173)
* **Backend API:** [http://localhost:8080/api](http://localhost:8080/api)
* **PostgreSQL:** `localhost:5433` (Database: `cinem_db`, User: `cinem_user`)
* **Redis:** `localhost:6379`

### Step 3: Run Standalone Services (Local Development)
```bash
# Terminal 1 - Start Database & Redis containers
make dev-db

# Terminal 2 - Run Spring Boot Backend
make dev-backend
# Or: cd cinem-backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Terminal 3 - Run Frontend Dev Server
make dev-frontend
# Or: cd ticket-frontend && npm run dev
```

---

## 4. Helpful Commands

| Action | Makefile Command | Docker / CLI Alternative |
|---|---|---|
| Show all available commands | `make help` | — |
| View aggregated logs | `make logs` | `docker compose logs -f` |
| Connect to PostgreSQL CLI | `make db-shell` | `docker compose exec postgres psql -U cinem_user -d cinem_db` |
| Hard reset database volume | `make db-reset` | `docker compose down -v && docker compose up -d postgres` |
| Stop all containers | `make down` | `docker compose down` |
| Clean containers, images & volumes | `make clean` | `docker compose down -v --rmi local` |
| Check Frontend lint & build | — | `cd ticket-frontend && npm run lint && npm run build` |
| Check Backend compilation | — | `cd cinem-backend && ./mvnw compile test-compile` |

---

## 5. Development Team (Group 01)

| Member Name | Student ID | Core Role |
|---|---|---|
| **Phan Huu Danh** | 24120280 | Project Manager + FullStack (Backend Core, Redis Seat-Lock, Auth, CI) |
| **Phi Hoang Duc** | 24120248 | FullStack Developer (Customer Web UI, Seat Map, Booking & Payment) |
| **Nguyen Van Cuong** | 24120274 | FullStack Developer (Admin Dashboard, Movie Catalog, F&B POS) |
| **Dinh Sy Bao** | 24120262 | AI Engineer (pgvector, RAG Pipeline, Gemini API, CinemBot) |
| **Do Duc Duy Thang** | 24120442 | AI Engineer (Dynamic Pricing, Recommendation Engine, Showtime Optimization) |

---

## 6. License & Academic Attribution
Developed for the **Software Architecture & Engineering** curriculum at **FIT - Ho Chi Minh City University of Science (HCMUS)**, 2026.
