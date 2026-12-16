# Cinem - Cinema Ticket Booking & Theater Management System

Cinem is a modular cinema platform for movie discovery, showtime management,
seat reservation, ticket payment, F&B ordering, staff operations, analytics,
and AI-assisted customer and administrator workflows.

The current implementation baseline is **R1.0 Final (UC01-UC19)**. Release and
acceptance evidence is tracked in [`docs/`](docs/), including the UC17 evidence
under [`docs/testing/evidence/uc17/`](docs/testing/evidence/uc17/).

## Technology and runtime services

| Area | Technology | Runtime scope |
| --- | --- | --- |
| Frontend | React 19, Vite 8, plain CSS | Port `5173` locally; nginx in Docker |
| Backend | Java 21, Spring Boot 4.1.1, Maven Wrapper | Port `8080`, context path `/api` |
| Database | PostgreSQL 16 with pgvector | Host port `5433`, database `cinem_db` |
| Cache and locks | Redis 7 | Port `6379`; seat holds use a 300-second TTL |
| CinemBot | Python service in `RAG/` | Internal port `8001` in Docker; PostgreSQL/pgvector retrieval |
| UC17 forecast | FastAPI service in `ML/serving/` | Port `8002`; read-only demand forecasting |
| AI | Google Gemini | Review summaries, CinemBot answers, optional UC17 explanation |
| Payments | VNPAY integration plus internal mock page | Sandbox/mock flows only |
| Orchestration | Docker Compose | PostgreSQL, Redis, UC17 forecast, CinemBot RAG, backend, frontend |

Authentication uses stateless JWT with the application roles
`ROLE_CUSTOMER`, `ROLE_STAFF`, and `ROLE_ADMIN`.

## Repository layout

```
cinem/
├── cinem-backend/       # Spring Boot modular monolith REST API
├── ticket-frontend/     # React/Vite customer, admin, and staff SPA
├── ML/                  # UC17 offline model contract and FastAPI serving
├── RAG/                 # CinemBot retrieval, ingestion, and HTTP service
├── supabase/            # PostgreSQL migrations, seeds, and database tests
├── tests/blackbox/      # PA4 black-box tests against a running local stack
├── docs/                # Requirements, design, API, testing, and evidence
├── scripts/             # Repository/database verification scripts
├── .github/workflows/   # CI workflows
├── docker-compose.yml   # Local multi-service orchestration
├── Makefile             # Development and database shortcuts
├── .env.example         # Environment variable template
├── AGENTS.md            # Agent and repository conventions
└── CONTRIBUTING.md      # Git and contribution conventions
```

## Quick start

### Prerequisites

- Docker and Docker Compose
- Java 21 JDK for local backend development
- Node.js 22 for local frontend development
- Python 3.10+ only to develop RAG or UC17 outside Docker

### 1. Configure the environment

```bash
git clone <repository-url>
cd cinem
cp .env.example .env             # Windows: Copy-Item .env.example .env
# Fill in local values; never commit .env.
```

Set `GEMINI_API_KEY` in `.env` (or in `RAG/.env`): CinemBot and the review
summaries need it. Leave `RAG_BASE_URL` unset so the backend uses the RAG
container.

### 2. Start the complete stack

```bash
make up                           # or: docker compose up -d --build
make db-seed
```

Compose starts PostgreSQL, Redis, the internal `uc17-forecast` and `rag`
services, the Spring Boot backend, and the frontend. The forecast and RAG
containers are intentionally not published to the host; the backend reaches
them at `http://uc17-forecast:8002` and `http://rag:8001`.

The first `make up` builds the RAG image (CPU PyTorch plus the
`intfloat/multilingual-e5-small` embedding model baked in, about 2 GB), so it
takes several minutes; later starts are fast. On its first start the RAG
container ingests movies, reviews, knowledge documents, and pricing into
pgvector if the index is empty. While running it keeps the index fresh on
its own: it re-ingests every `RAG_REINGEST_MINUTES` (default 30), and the
backend asks it to refresh within about a minute after a review, movie, or
price changes (`RAG_INGEST_TOKEN`, see [`RAG/README.md`](RAG/README.md)).
CinemBot connects to PostgreSQL as its own account, `cinem_rag`, which can
read the data it answers from and write only its own index; it cannot change
or drop anything else (`make rag-db-check` proves it). The one-shot
`rag-db-role` service creates that account on every `make up`; set
`RAG_DB_PASSWORD` in `.env`.
After `make db-seed` or a direct database edit, refresh it immediately:

```bash
make rag-ingest                   # docker compose exec rag python -m RAG ingest
make logs-rag                     # follow the RAG logs
```

Access the host-published services at:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:8080/api](http://localhost:8080/api)
- PostgreSQL: `localhost:5433` (`cinem_db`)
- Redis: `localhost:6379`

### 3. Develop CinemBot RAG outside Docker (optional)

The full Compose stack already runs CinemBot. To edit RAG code without
rebuilding the image, run it on the host instead:

```bash
python -m venv RAG/.venv
# PowerShell: RAG\.venv\Scripts\Activate.ps1
# Bash:       source RAG/.venv/bin/activate
python -m pip install -r RAG/requirements.txt
python -m RAG ingest
```

Then add `RAG_BASE_URL=http://host.docker.internal:8001` to `.env`, run
`docker compose up -d backend` so the backend picks it up, and start RAG with
`make dev-rag` (it stops the `rag` container and serves on `0.0.0.0:8001`).
Remove the line and run `docker compose up -d` again to return to the
container. See [`RAG/README.md`](RAG/README.md).

### 4. Run UC17 forecast standalone (only outside full Compose)

The full Compose stack already starts this service. For a local backend run,
install the serving dependencies and start it separately:

```bash
python -m pip install -r ML/requirements-serve.txt
python -m uvicorn ML.serving.app:app --host 127.0.0.1 --port 8002
```

Configure `UC17_DATABASE_URL` or the matching `POSTGRES_*` variables and use
`UC17_BASE_URL=http://localhost:8002` for the local Spring Boot process. The
forecast service reads PostgreSQL and never writes showtimes. The backend owns
the transactional UC14 Apply operation.

The admin UI is available at `/admin/showtimes`. It uses the real backend by
default. `VITE_MOCK_UC17=true` is for isolated frontend tests only; its
in-memory state is not evidence of database persistence. Keep it `false` for
integration and acceptance checks. See [`ML/README.md`](ML/README.md),
[`revenue/README.md`](cinem-backend/src/main/java/com/example/cinem/revenue/README.md),
and [`docs/testing/evidence/uc17/`](docs/testing/evidence/uc17/).

## Useful commands

| Action | Command |
| --- | --- |
| Show shortcuts | `make help` |
| Start/stop full stack | `make up` / `make down` |
| Start only database and Redis | `make dev-db` |
| Run backend locally | `make dev-backend` |
| Run frontend locally | `make dev-frontend` |
| Run RAG locally | `make dev-rag` |
| Re-ingest CinemBot data | `make rag-ingest` |
| Follow RAG logs | `make logs-rag` |
| Apply migrations | `make db-migrate` |
| Load demo data | `make db-seed` |
| Load analytics/UC17 history | `make db-seed-analytics` |
| Check pgvector setup | `make db-check-rag-pgvector` |

## Verification

```bash
cd ticket-frontend && npm ci && npm run lint && npm run build
cd ../cinem-backend && ./mvnw compile test-compile
cd .. && python -m unittest discover -s RAG/tests -v
```

CI (`.github/workflows/ci-dev.yml`) runs the frontend lint/build, the backend
compile, and the RAG unit tests on every push and pull request to `dev`.
The RAG tests mock every external service, so they need no requirements,
database, or API key.

The frontend Vitest suite is run with `cd ticket-frontend && npm test`. Backend
unit and integration tests use `cd cinem-backend && ./mvnw test`. The historical
PA4 black-box suite is documented in
[`tests/blackbox/README.md`](tests/blackbox/README.md).

## Documentation

- Requirements and use cases: [`docs/requirements/`](docs/requirements/)
- API contract: [`docs/api/api-specification.md`](docs/api/api-specification.md)
- Development phases: [`docs/development-phases.md`](docs/development-phases.md)
- UC17 decisions and evidence: [`docs/testing/evidence/uc17/`](docs/testing/evidence/uc17/)
- Contribution rules: [`CONTRIBUTING.md`](CONTRIBUTING.md)

Developed for the Software Architecture & Engineering curriculum at FIT,
Ho Chi Minh City University of Science (HCMUS), 2026.
