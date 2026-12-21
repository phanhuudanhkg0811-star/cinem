# CinemBot live-data routing

## Purpose

CinemBot keeps static explanations in PostgreSQL/pgvector, but reads current
prices, showtimes and seat availability from the Spring Boot Backend at answer
time. The RAG service does not embed showtimes or Redis seat locks.

```text
question
  -> hybrid IntentRouter
  -> LiveDataOrchestrator
  -> Backend read API
  -> LIVE_API_CONTEXT
  -> Gemini answer composer (or deterministic fallback)
```

Static questions continue to use the existing pgvector retrieval path.

## Supported live routes

| Intent | Backend source |
|---|---|
| `SHOWTIMES` | `GET /api/v1/showtimes?movieId=...&date=...` |
| `SEAT_AVAILABILITY` | `GET /api/v1/showtimes/{showtimeId}/seats` |
| `DYNAMIC_PRICE` (movie or showtime given) | `GET /api/v1/showtimes/{showtimeId}/seats` (seat `price`, same as checkout) |
| `DYNAMIC_PRICE` (room, date and time only) | `POST /api/v1/public/pricing/quote` |

The seat API is authoritative for available seats because it combines booked
tickets in PostgreSQL with active Redis locks. The public pricing endpoint is a
read-only wrapper around the existing `PricingCalculationService`; admin CRUD
endpoints remain protected.

## Configuration

Set these variables in `RAG/.env` when the Backend is reachable at the default
local URL:

```dotenv
CINEM_BACKEND_BASE_URL=http://localhost:8080/api
CINEM_BACKEND_TIMEOUT_MS=3000
```

When RAG runs in a container and Backend runs on the host, use
`http://host.docker.internal:8080/api` instead.

## Answer policy

Gemini may rewrite live API data into natural Vietnamese, but it must not
recalculate prices, invent showtimes, or treat RAG pricing documents as the
current price. API sources use `source_type` values beginning with `API_`, have
`score: null`, and are shown in the frontend as direct Backend sources.

A price for a specific showtime is read from that showtime's seat map, because
checkout prices seats from the showtime base price while the generic quote
starts from the room's STANDARD matrix price.

Each part of a multi-part question runs independently: when one part needs
more input (for example the seat type for a price), the answered parts are
still returned and a follow-up question is appended.

If Gemini is unavailable, the orchestrator returns a deterministic answer from
the API result. If Backend is unavailable, it does not fall back to stale RAG
data; it asks the user to try again later.

The current implementation is single-turn. A follow-up such as “suất 20h còn
ghế không?” needs a movie/showtime in the same request until conversation
context is added.
