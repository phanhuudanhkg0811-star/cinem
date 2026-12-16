# Cinem - Agent Context & Guidelines

This document provides the full technical context, architecture specifications, and development conventions of the **Cinem** project for AI Coding Agents (such as Google Antigravity).

---

## 1. Project Overview

* **Project Name:** Cinem (Cinema Ticket Booking System)
* **Goal:** Online movie ticket booking platform (managing movies, showtimes, auditoriums/screens, seat reservation, user accounts, and payments).
* **Repository Layout:** Monorepo containing Frontend, Backend, Database scripts, and documentation.

```
cinem/
├── cinem-backend/       # Spring Boot REST API
├── ticket-frontend/     # React SPA (Vite)
├── supabase/            # Supabase PostgreSQL migrations, seeds & tests
├── docs/                # SRS, API specifications, and design documents
├── .github/workflows/   # CI/CD Workflows (GitHub Actions)
├── docker-compose.yml   # Multi-container Docker orchestration
├── Makefile             # Development helper shortcuts
└── AGENTS.md            # Agent context & instructions (this file)
```

---

## 2. Tech Stack & Environment

| Layer | Technology / Version | Notes |
|---|---|---|
| **Backend** | Java 21, Spring Boot 4.1.1, Maven Wrapper (`./mvnw`) | Port `8080`, Context Path `/api` |
| **Frontend** | React 19, Vite 8, ESLint 10, Node 22 | Port `5173` |
| **Database** | PostgreSQL 16 | Port `5433` (local/compose), DB: `cinem_db` |
| **Containers** | Docker & Docker Compose | Defined in `docker-compose.yml` |

---

## 3. Architecture & Coding Conventions

### 3.1 Backend (`cinem-backend`)
* **Layered Architecture:**
  * `controller/`: REST endpoints mapped under `/api/...`. Always receive/return DTOs and validate incoming requests with `@Valid`.
  * `service/` & `service/impl/`: Business logic, transactional boundaries (`@Transactional`).
  * `repository/`: Spring Data JPA interfaces.
  * `entity/`: JPA entities mapping to PostgreSQL tables.
  * `dto/`: Request/Response data transfer objects. Never expose raw JPA entities directly to API responses.
  * `exception/`: Global Exception Handler (`@RestControllerAdvice`).
  * `config/`: SecurityConfig (stateless JWT), CorsConfig, JPA/Auditing config.
* **Java Standards:**
  * Leverage modern Java 21 features (records for DTOs, Pattern Matching, Switch expressions).
  * Use Lombok (`@Getter`, `@Setter`, `@RequiredArgsConstructor`, `@Builder`) to eliminate boilerplate.
  * Always validate inputs using `jakarta.validation.constraints`.

### 3.2 Frontend (`ticket-frontend`)
* **Framework & Code Structure:**
  * Functional React components + Hooks.
  * Clear folder structure: `src/components/`, `src/pages/`, `src/services/` (API client), `src/hooks/`, `src/context/` (or state store).
* **Linter & Build Standards:**
  * Strict adherence to ESLint rules (`npm run lint`).
  * Avoid unused variables, missing hook dependencies, or syntax issues that break CI pipelines.

---

## 4. Git & CI/CD Conventions (Mandatory)

### 4.1 Branch Naming
Format: `<type>/<scope>-<short-description>`
* `type`: `feat`, `fix`, `hotfix`, `refactor`, `docs`, `chore`
* `scope`: `fe`, `be`, `db`
* Examples:
  * `feat/be-auth-api`
  * `feat/fe-login-page`
  * `fix/fe-booking-button-crash`

### 4.2 Conventional Commits
Format: `<type>(<scope>): <short description>`
* **Language:** English.
* **Tense:** Imperative present (`add`, `fix`, `update`; never `added`, `fixed`).
* **No trailing period.**
* **Examples:**
  * `feat(be): add JWT authentication with refresh token`
  * `feat(fe): add movie detail page`
  * `fix(fe): fix seat selection not highlighting on click`
  * `fix(be): handle duplicate email registration error`

### 4.3 Branching & Pull Request Strategy
* Key branches: `main` (Production), `dev` (Development).
* **Golden Rules:**
  * Never commit or push directly to `main` or `dev`.
  * Always create Pull Requests targeting the `dev` branch.
  * Never commit `.env` files containing credentials or secrets.

### 4.4 CI Verification (`ci-dev.yml`)
Every PR and push to `dev` runs automated checks:
1. **Frontend:** `npm ci` ➔ `npm run lint` ➔ `npm run build`
2. **Backend:** `./mvnw compile -B` ➔ `./mvnw test-compile -B`
3. **RAG:** `python -m unittest discover -s RAG/tests -v` (Python 3.13, no requirements needed; all external services are mocked)
*All generated code must pass linter and compile checks successfully before submitting changes.*

---

## 5. Common Development Commands

| Action | Command (Makefile or CLI) |
|---|---|
| **Run entire stack** | `make up` or `docker compose up -d --build` |
| **Stop stack** | `make down` or `docker compose down` |
| **Run DB only** | `make dev-db` |
| **Run Backend standalone** | `cd cinem-backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (or `make dev-backend`) |
| **Run Frontend standalone** | `cd ticket-frontend && npm run dev` (or `make dev-frontend`) |
| **Check Frontend Lint & Build** | `cd ticket-frontend && npm run lint && npm run build` |
| **Check Backend Compile** | `cd cinem-backend && ./mvnw compile test-compile` |

