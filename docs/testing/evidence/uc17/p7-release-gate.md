# UC17 P7 — Release gate result

Date: 2026-12-13 (Asia/Ho_Chi_Minh)
Branch: `feat/fe-uc17-showtime-optimization`
PR target: `dev`

## Gate results

| Area | Command | Result |
|---|---|---|
| ML | `.\\.venv\\Scripts\\python.exe -m unittest discover -s ML/tests -t . -v` | PASS — 29 tests |
| Frontend lint | `npm.cmd run lint` | PASS |
| Frontend tests | `npm.cmd run test -- --run` | PASS — 11 files, 53 tests |
| Frontend build | `VITE_MOCK_UC17=false; npm.cmd run build` | PASS |
| Backend compile | `.\\mvnw.cmd compile test-compile` | PASS |
| Backend UC17 targeted tests | `.\\mvnw.cmd "-Dtest=ShowtimeOptimizationControllerTest,AIShowtimeOptimizerServiceImplTest,AIShowtimeOptimizerServiceImplIntegrationTest,ShowtimeDailyCapPolicyTest,ScheduleProposalContractValidatorTest" test -B` | PASS — 24 tests |
| Diff whitespace | `git diff --check` | PASS |
| Candidate `.env` files | tracked/candidate scan | PASS — no `.env`; only `.env.example` files are tracked |
| Credential scan | changed/candidate files | PASS — no literal credential; environment-variable access in `ML/serving/queries.py` is intentional |

The frontend build emitted the existing large-chunk warning for the main
bundle (`1,927.33 kB` before gzip). It did not fail the build.

## Scope and limitations

- P0–P6 evidence is present in this directory, including live UI, API,
  database persistence, and rollback evidence.
- Analytics history is simulated/demo data and is not production traffic.
- No volume reset or database deletion was performed.
- No commit or push was performed by this gate run.
