# Black-box API Tests (PA4)

`pa4_blackbox_api_tests.py` runs the PA4 black-box test cases against a **running** Cinem stack. It sends real HTTP requests to the backend, compares the observable results with the expectations derived from the Use-Case Specification (UCS v2.x), and writes the evidence (request, response, expected/actual, Pass/Fail) to a JSON file.

The script uses only the Python standard library.

## Coverage

21 test cases from `TestCases_Group01_v1.1.xlsx`:

| Use case | Test cases | Topics |
| --- | --- | --- |
| UC01 Authentication | TC_UC01_01 – 06 | Register, duplicate e-mail, login, wrong password, input validation, admin API with a customer token |
| UC03 Seat selection | TC_UC03_01 – 07 | Seat hold, conflict between two customers, 8-seat limit, release, sold seat, 300-second TTL, concurrent hold |
| UC04 Checkout & payment | TC_UC04_01 – 07 | Mock payment, coupons (valid, unknown, exhausted), cancelled payment, unheld seats, booking without payment |
| UC05 E-ticket & history | TC_UC05_01 | Viewing another customer's order by order code |

## How to Run

From the repository root:

```bash
docker compose up -d --build     # PostgreSQL, Redis, backend, frontend
make db-seed                     # demo accounts, movies and showtimes
python tests/blackbox/pa4_blackbox_api_tests.py result.json
```

- `--skip-ttl` skips TC_UC03_06, which waits more than 5 minutes for a seat hold to expire.
- The backend must be reachable at `http://localhost:8080/api`, and the PostgreSQL container must be named `cinem-postgres`. The script reads some database state with `docker exec cinem-postgres psql`. Set `DOCKER_BIN` if the Docker CLI is not on `PATH`.

> **Warning:** the script writes real data (new test users `bb_<run>@test.cinem.vn`, seat holds, bookings, coupon usage). Run it only against a local or test database, never against shared or production data.

It is not part of CI because it needs the full stack running.

## Evidence

The run recorded in the PA4 Test Report (run `21ffb4`, 20/11/2026: 16 Pass, 5 Fail; defects B006–B009 and B011) is stored in [`docs/testing/evidence/PA4_BlackBox_Evidence_20261120.json`](../../docs/testing/evidence/PA4_BlackBox_Evidence_20261120.json).
