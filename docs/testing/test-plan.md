# 🧪 Quality Assurance & Test Plan

This document defines the testing strategy, verification scopes, core test cases, and defect management workflow for the **Cinem** system.

---

## 1. Test Strategy & Scope

### 1.1 Testing Layers

| Level | Coverage Scope | Target Metric | Primary Tools |
|---|---|---|---|
| **Unit Testing** | Service business logic, utility classes, DTO validators | ≥ 80% line coverage | JUnit 5, Mockito, JaCoCo |
| **Integration Testing**| JPA repositories, DB transactions, Redis distributed locking | ≥ 75% API coverage | Spring Boot Test, Testcontainers |
| **API Testing** | REST endpoints contract compliance and status codes | 100% of core endpoints | MockMvc, Postman, REST-assured |
| **Concurrency Testing**| Seat lock race conditions, simultaneous checkout | 100+ concurrent users | JMeter, custom multithreaded test scripts |
| **Acceptance Testing** | End-to-end customer booking and admin operational flows | > 90% pass rate at M5 | Manual & automated acceptance suites |

### 1.2 Test Environment

| Component | Specification |
|---|---|
| **Operating System** | Ubuntu 22.04 LTS (CI) / Windows 11 / macOS |
| **JDK** | Eclipse Temurin JDK 21 |
| **Node.js** | Node.js v22.x LTS |
| **Database** | PostgreSQL 16 (with `pgvector` extension) |
| **Cache Engine** | Redis 7.x |
| **Browsers** | Google Chrome (latest), Mozilla Firefox, Apple Safari |

---

## 2. Core Test Cases

### 2.1 Module: Authentication & RBAC (UC01)

| Test ID | Test Case Title | Steps | Input Data | Expected Result | Pass/Fail |
|---|---|---|---|---|---|
| **TC-AUTH-01** | Successful Registration | Submit registration form with valid email and password | `email: "newuser@cinem.vn", pass: "Pass123!"` | User created with role `CUSTOMER`, 201 Created | |
| **TC-AUTH-02** | Duplicate Email Registration | Attempt registration with an existing email address | `email: "existing@cinem.vn"` | Request rejected with 409 Conflict error | |
| **TC-AUTH-03** | Successful Login | Submit valid login credentials | `email: "user@cinem.vn", pass: "CorrectPass"` | Returns 200 OK with signed JWT containing user role | |
| **TC-AUTH-04** | Invalid Password Attempt | Submit incorrect password | `pass: "WrongPass"` | Returns 401 Unauthorized with generic error message | |
| **TC-AUTH-05** | Unauthorized Admin Route Access | Access `/api/v1/admin/*` using `CUSTOMER` JWT | Bearer Customer Token | Returns 403 Forbidden | |

### 2.2 Module: Distributed Seat Locking (UC03)

| Test ID | Test Case Title | Steps | Input Data | Expected Result | Pass/Fail |
|---|---|---|---|---|---|
| **TC-SEAT-01** | Single Seat Lock Acquisition | Request lock on an unreserved seat | `showtimeId: 10, seatId: 15` | Redis key created with 300s TTL; returns 200 OK | |
| **TC-SEAT-02** | Seat Lock Collision / Race Condition | 2 concurrent requests for the exact same seat within 10ms | `User A & B, seatId: 15` | User A gets 200 OK; User B receives 409 Conflict | |
| **TC-SEAT-03** | Max 8-Seat Allocation Limit | Attempt to acquire 9th seat in a single session | Session holding 8 seats | System halts request; returns 400 Bad Request | |
| **TC-SEAT-04** | Seat Lock TTL Expiration | Wait for 300 seconds without checking out | Held seat in Redis | Key expires in Redis; seat reverts to Available | |
| **TC-SEAT-05** | Redis Down Graceful Fallback | Terminate Redis container and attempt seat reservation | Redis offline | Fallback triggers PostgreSQL pessimistic lock | |

### 2.3 Module: Payment & E-Ticket (UC04, UC05)

| Test ID | Test Case Title | Steps | Input Data | Expected Result | Pass/Fail |
|---|---|---|---|---|---|
| **TC-PAY-01** | Successful Payment & Ticket Generation | Complete payment in VNPAY sandbox | Valid order reference | Order marked `PAID`, HMAC-SHA256 QR ticket generated | |
| **TC-PAY-02** | Payment Sandbox Outage Failover | Simulate payment gateway 500 error | Gateway unreachable | System switches seamlessly to Mock Payment fallback | |
| **TC-PAY-03** | Expired Lock Payment Reconciliation | Pay after the 5-minute seat lock TTL expired | Lapsed seat hold | Order set to `PENDING_RECONCILIATION`; alert logged | |

### 2.4 Module: QR Check-in (UC15)

| Test ID | Test Case Title | Steps | Input Data | Expected Result | Pass/Fail |
|---|---|---|---|---|---|
| **TC-GATE-01** | Valid Ticket Check-in | Scan authentic QR within entry window (-30m to +20m) | Valid HMAC QR string | Emerald green screen, ticket status `CHECKED_IN` (< 1s) | |
| **TC-GATE-02** | Replay Attack / Duplicate Entry | Scan the exact same QR code a second time | Previously scanned QR | Red alert buzzer: "ACCESS REJECTED: TICKET ALREADY USED" | |
| **TC-GATE-03** | Forged QR Signature | Scan QR code with tampered payload / signature | Forged signature | Security intrusion logged; admission denied | |

---

### 2.5 Module: AI Showtime Optimization (UC17)

UC17 is an admin-only flow. The implementation maps the business actor
Cinema Manager to `ROLE_ADMIN`; `ROLE_STAFF` (including the seeded
`manager@cinem.vn` account) is a negative RBAC case and must receive `403`.
The local analytics history is simulated/demo data and must be labeled as such.

| Test ID | Test Case Title | Steps | Expected Result | Evidence / Result |
|---|---|---|---|---|
| **TC-UC17-01** | Model readiness and proposal contract | Call `/model`, then `/propose` for a Monday in the current/future week | Ready model returns metadata; proposal stays inside the seven-day target week, uses Vietnam-local times, starts no earlier than 08:00, has no room overlap, and matches room format | `docs/testing/evidence/uc17/p6-live-health-model-propose-apply.log` |
| **TC-UC17-01A** | CP-SAT chooses count and assignments | Propose a week with more compatible candidates than the old Greedy schedule | CP-SAT chooses the feasible number of new showtimes from all candidates; the primary path does not call Greedy or receive a Greedy slot budget | ML optimizer unit tests |
| **TC-UC17-02** | Final-state daily movie cap | Count all non-cancelled showtimes and selected Apply items per Vietnam-local day | Every movie count is at most `max(1, floor(N / 2))`; the rule also applies when only one movie remains | P2/P6 automated and live evidence |
| **TC-UC17-03** | Locked and cancelled showtimes | Propose with existing showtimes and cancelled rows in the target week | Existing non-cancelled rows are returned as locked and not resent; cancelled rows do not count toward the cap | P6 test matrix |
| **TC-UC17-04** | Atomic Apply | Submit a batch containing one valid item and one invalid item | HTTP `400`, `404`, or `409` as appropriate; the transaction rolls back every item | `p6-rollback-results.json` |
| **TC-UC17-05** | Forecast/model/Gemini failure | Stop forecast, make model unavailable, or omit Gemini key | Forecast/model failures are `503`; Gemini failure leaves a deterministic proposal with `explanation = null` | P5/P6 evidence |
| **TC-UC17-06** | Production persistence | Apply with `VITE_MOCK_UC17=false`, open the schedule tab, reload, and read PostgreSQL | New rows have `SCHEDULED` status and remain visible after reload; mock mode alone is not persistence evidence | P6 database readback and screenshots |

## 3. Bug Tracking & Reporting Template

```markdown
### BUG-XXX: [Brief Bug Title]
- **Severity:** Critical / Major / Minor / Trivial
- **Module Affected:** [e.g., Seat-Lock, Payment, Admin Dashboard]
- **Environment:** [e.g., Local Docker, Development, CI Ubuntu]
- **Reproduction Steps:**
  1. Navigate to ...
  2. Select ...
  3. Submit ...
- **Actual Behavior:** 
- **Expected Behavior:** 
- **Log / Screenshot:** 
- **Reported By:** [Member Name]
- **Assigned To:** [Member Name]
- **Status:** Open / In Progress / Resolved / Closed
```

---

## 4. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial test plan baseline. |
| 2.0 | 30/10/2026 | Group 01 | English translation and expanded test cases covering Redis, Payment, and QR security. |
