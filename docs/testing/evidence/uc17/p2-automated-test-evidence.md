# UC17 P2 automated test evidence

Execution date: 2026-12-12
Status at capture time: **P2 automated verification passed**. P3–P7 are
documented in the later phase evidence files in this directory.

## Automated suites

| Area | Command | Result |
|---|---|---|
| ML optimizer and API | `.\\.venv\\Scripts\\python.exe -m unittest discover -s ML/tests -t . -v` | 28 passed |
| Backend | `cinem-backend\\mvnw.cmd test -B` | 328 passed |
| Frontend | `npm.cmd test -- --run` | 52 passed |
| Frontend lint | `npm.cmd run lint` | Passed |
| Frontend production build | `$env:VITE_MOCK_UC17='false'; npm.cmd run build` | Passed |

The ML suite covers target-week boundaries, opening time, the 50% actual-showtime
cap, maintenance rooms, format mismatch, movie coverage, locked showtimes, and
cross-room conflicts. Backend tests cover successful Apply, transaction rollback,
409 conflicts, 404 movie/room lookup failures, 400 UC14 validation, 503 forecast
unavailability, and 403 customer/staff access denial. Frontend tests cover the
real API service contract, proposal selection, Apply mapping, and 400/409/503
error propagation.

## Earlier production-mode API smoke (historical)

The following API smoke results are retained from an earlier local-stack run.
They were not rerun in this P2 execution and must not be used as the current
P3 environment or P4 live E2E result. Fresh live health/model/propose/apply and
database readback remain deferred to P3/P4.

Executed against the local Docker stack with `VITE_MOCK_UC17=false`:

1. `GET /api/v1/admin/ai/schedule-optimization/model` returned ready model metadata.
2. `GET /api/v1/admin/ai/schedule-optimization/heatmap?days=28` returned 28 cells.
3. `POST /api/v1/admin/ai/schedule-optimization/propose` for `2026-12-14` returned
   98 items; existing 10:00 showtimes were returned as `locked`.
4. `POST /api/v1/admin/ai/schedule-optimization/apply` succeeded for one unlocked
   item and returned created showtime `id=3007`.
5. `GET /api/v1/showtimes/schedule?date=2026-12-14` returned the created item with
   status `SCHEDULED`.
6. Stopping `uc17-forecast` made proposal return HTTP 503; the service was then
   started again and its health endpoint returned `modelReady=true`.

## Regression fixed during P2

The showtime query used `date AT TIME ZONE`, which PostgreSQL compared as a
timezone-less timestamp and shifted the lower bound to 07:00 in the UTC database
session. Existing 10:00 local showtimes were therefore omitted from the optimizer
input. The query now casts to `timestamp` before `AT TIME ZONE`, and
`ML/tests/test_queries.py` prevents the regression.

## Current verification boundary

The current P2 run proves automated component, backend integration, lint and
production-build checks only. It does not prove Docker health, live login,
forecast readiness, production persistence, browser click-through or database
readback. Mock Apply remains UI evidence only, consistent with
`frontend-mock-verification.md`.
