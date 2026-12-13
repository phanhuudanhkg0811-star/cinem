# UC17 P3 — Integration environment preparation

Date: 2026-12-12 (Asia/Ho_Chi_Minh)

## Scope and safety boundary

P3 was executed without resetting Docker volumes, truncating tables, deleting rows, or running `docker compose down -v`.

The standard demo seed is not safe to rerun in this environment: `supabase/seeds/demo-data.sql` starts with `TRUNCATE ... RESTART IDENTITY CASCADE`. The current database already contains the demo catalog, accounts, bookings, and analytics history, so that destructive seed was skipped.

The standard migration helper also was not run blindly. There is no Supabase migration tracking table in this database, and `20261203000000_rag_pgvector_384.sql` contains `DROP TABLE IF EXISTS knowledge_embeddings`. The existing schema was checked instead and contains the current RAG/UC17-related structures and data. Reapplying that migration would be a destructive operation requiring separate approval.

## Compose and service checks

Configured services: `postgres`, `redis`, `uc17-forecast`, `backend`, `frontend`.

Observed with `docker compose ps`:

| Service | Container state | Result |
|---|---|---|
| PostgreSQL | Up, healthy | PASS |
| Redis | Up, healthy | PASS |
| uc17-forecast | Up, healthy | PASS |
| backend | Up | PASS; authenticated API checks below |
| frontend | configured; no container row in the observed `ps` output | not used as a P3 blocker |

Direct checks:

- PostgreSQL `pg_isready`: accepting connections on database `cinem_db`.
- Redis `redis-cli ping`: `PONG`.
- Backend `POST /api/v1/auth/login`: successful for the seeded admin account.
- The unauthenticated actuator request returned HTTP 401, so it is not used as a claim that the backend is unhealthy.

## Migration/schema and seed checks

The database reports PostgreSQL 16.16 and has the expected `vector`, `pg_trgm`, and `unaccent` extensions. Existing row counts after the safe UC17 fixture insert are:

| Table | Rows |
|---|---:|
| `users` | 10 |
| `movies` | 18 |
| `screening_rooms` | 5 |
| `showtimes` | 1542 |
| `booking_orders` | 10180 |
| `physical_seats` | 118 |
| `knowledge_embeddings` | 57 |

The existing catalog and analytics history therefore satisfy the P3 prerequisite. The analytics history is simulated/demo history and must be labeled that way in later evidence; it is not production traffic.

## Forecast/model readiness

The internal forecast service returned:

```json
{"status":"ok","modelReady":true}
```

The model endpoint returned `ready=true`, version `2026-12-05`, `trainedAt=2026-12-05T10:54:18Z`, test MAE `0.0710226477026647`, and baseline MAE `0.16817439439203355`.

## Authentication and RBAC

- `admin@cinem.vn` login: PASS.
- `/api/v1/auth/me`: `admin@cinem.vn`, `ROLE_ADMIN`, active.
- Admin model-readiness endpoint: HTTP 200.
- `manager@cinem.vn` model-readiness endpoint: HTTP 403. This account is reserved for the negative RBAC test and is not a UC17 actor.

## Dedicated UC17 fixtures

Applied safely from `supabase/seeds/uc17-test-fixtures.sql`. The script is insert/update-only for dedicated IDs and contains no reset or delete operation.

| Fixture | Data | Intended test |
|---|---|---|
| Maintenance room | Room `9901`, `ROOM_2D`, `MAINTENANCE` | Room becomes unavailable before Apply |
| Active compatible room | Room `9902`, `ROOM_IMAX`, `ACTIVE` | Compatible proposal and conflict setup |
| Locked showtime | Showtime `99001`, movie `1`, room `9902`, 2026-12-22 10:00–12:46 Vietnam time, `SCHEDULED` | Locked item must not be sent again |
| Apply conflict | Showtime `99002`, movie `1`, room `9902`, 2026-12-23 18:30–21:16 Vietnam time, `SCHEDULED` | Slot is occupied before Apply |
| Format mismatch | Movie `2` supports `2D`; room `9902` is `ROOM_IMAX` | Proposal/apply format validation failure |

P3 is complete. Live browser proposal/apply, persistence reload, and rollback/failure scenarios remain P4/P5 work and were not claimed as executed here.
