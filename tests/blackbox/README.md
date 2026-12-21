# Black-box API tests (PA4)

`pa4_blackbox_api_tests.py` sends real HTTP requests to a running local Cinem
stack and records request, response, expected/actual result, and Pass/Fail
evidence. It uses only the Python standard library.

This is a historical PA4 suite for UC01, UC03, UC04, and UC05. It is not the
UC17 acceptance suite; current UC17 evidence is under
[`docs/testing/evidence/uc17/`](../../docs/testing/evidence/uc17/).

## Coverage

The script contains 21 cases from `TestCases_Group01_v1.1.xlsx`:

| Use case | Cases | Topics |
| --- | --- | --- |
| UC01 Authentication | `TC_UC01_01`-`06` | Registration, login, validation, and role protection |
| UC03 Seat selection | `TC_UC03_01`-`07` | Holds, conflicts, limits, release, sold seats, TTL, concurrency |
| UC04 Checkout and payment | `TC_UC04_01`-`07` | Mock payment, coupons, cancellation, and booking guards |
| UC05 E-ticket and history | `TC_UC05_01` | Cross-customer order access protection |

## How to run

From the repository root:

```bash
docker compose up -d --build
make db-seed
python tests/blackbox/pa4_blackbox_api_tests.py result.json
```

The Compose command also starts the UC17 forecast container, but this PA4
script does not exercise UC17. The backend must be reachable at
`http://localhost:8080/api`, and the PostgreSQL container must be named
`cinem-postgres`. Use `--skip-ttl` to skip the test that waits over five
minutes for a seat hold to expire. Set `DOCKER_BIN` if Docker is not on PATH.

> Warning: the suite writes users, seat holds, bookings, and coupon usage. Run
> it only against a disposable local/test database.

The suite is not part of CI because it requires the full stack and writes data.

## Historical evidence

The PA4 report snapshot (run `21ffb4`, 20/11/2026: 16 Pass, 5 Fail;
defects B006-B009 and B011) is stored in
[`docs/testing/evidence/PA4_BlackBox_Evidence_20261120.json`](../../docs/testing/evidence/PA4_BlackBox_Evidence_20261120.json).
