# UC17 — Contract and documentation alignment audit

Date: 2026-12-13 (Asia/Ho_Chi_Minh)
Branch: `feat/fe-uc17-showtime-optimization`

## Current source of truth

The implementation and the documents now use the same UC17 contract:

- The business actor is Cinema Manager, implemented by `ROLE_ADMIN`.
- `admin@cinem.vn` is the primary E2E actor.
- `manager@cinem.vn` is seeded as `ROLE_STAFF`; it is not a UC17 actor and is
  used only for negative RBAC verification.
- The daily movie cap is evaluated on the final non-cancelled state across all
  rooms: `max(1, floor(N / 2))`. The rule has no one-movie exemption.
- Existing locked showtimes are grandfathered, are not resent by Apply, and
  remain included in the final-state denominator.
- Cancelled showtimes are excluded from the denominator. Dates and times use
  the Vietnam timezone contract; proposal slots are within the requested
  Monday–Sunday week, start no earlier than 08:00, and respect the UC14
  overlap/cleaning-buffer and room-format rules.
- Java remains the authorization and Apply boundary. Apply is transactional
  and all-or-nothing; the Python forecast service is read-only for proposal
  generation.
- Analytics history used by the model is simulated/demo data, not production
  traffic.
- `VITE_MOCK_UC17=true` is frontend-memory/UI evidence only. It is not proof
  of PostgreSQL persistence; production persistence evidence uses the real
  backend with `VITE_MOCK_UC17=false` and the SQL readback.

## Files aligned

The contract is reflected in:

- `docs/requirements/use-cases.md`
- `docs/requirements/SRS.md`
- `docs/api/api-specification.md`
- `docs/design/architecture.md`
- `cinem-backend/src/main/java/com/example/cinem/revenue/README.md`
- `ML/README.md`
- `ticket-frontend/src/routes/README.md`
- `ticket-frontend/src/services/README.md`
- `docs/testing/test-plan.md`
- `docs/superpowers/plans/2026-12-04-uc17-ai-showtime-optimization.md`
- `docs/REMAINING_USE_CASES_PLAN.md`
- `docs/TEAM_TASK_ALLOCATION.md`, `docs/development-phases.md`, and
  `docs/design/cinem-schema.dbml`
- `docs/ui/ui-design.md`, `docs/reports/progress-report.md`, and the
  backend/frontend/ML README and utility documentation
- `ML/uc17_demand_forecast.ipynb` and the UC07 engagement documentation

The implementation points checked against those documents are
`ML/serving/optimizer.py`, the Java final-state cap policy and Apply service,
and the frontend mock validator.

## Regression verification after alignment

| Area | Result |
|---|---|
| ML unit tests | PASS — 29 tests |
| Frontend lint | PASS |
| Frontend tests | PASS — 11 files, 53 tests |
| Backend UC17 targeted tests | PASS — 24 tests |
| `git diff --check` | PASS |

The targeted regression includes the one-movie final-state cap case. The live
P4/P5 evidence remains in the P6 package; the screenshots remain UI evidence,
while PostgreSQL readback is the persistence proof.
